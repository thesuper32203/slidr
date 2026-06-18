import sharp from 'sharp'
import { pool } from './db.js'
import { signView, uploadTikTokImage, deleteTikTokImages } from './storage.js'
import { logInfo, logError } from './logger.js'

const PUBLIC_BASE_URL = process.env.TIKTOK_MEDIA_BASE_URL || 'https://slidr-production.up.railway.app'
const CLIENT_KEY = process.env.TIKTOK_CLIENT_KEY
const CLIENT_SECRET = process.env.TIKTOK_CLIENT_SECRET

// Thrown for expected, user-facing publish failures (no TikTok connection, no
// images, TikTok rejected the upload…). Carries a stable `code` + HTTP `status`
// so the route can answer the client and the scheduler can store the reason.
export class PublishError extends Error {
  constructor(message, code, status = 502) {
    super(message)
    this.name = 'PublishError'
    this.code = code
    this.status = status
  }
}

export async function refreshAccessToken(conn) {
  const tokenRes = await fetch('https://open.tiktokapis.com/v2/oauth/token/', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      client_key: CLIENT_KEY,
      client_secret: CLIENT_SECRET,
      grant_type: 'refresh_token',
      refresh_token: conn.refresh_token,
    }),
  })
  const data = await tokenRes.json()
  if (data.error) throw new Error(`TikTok token refresh failed: ${data.error}`)

  const accessTokenExpiresAt = data.expires_in
    ? new Date(Date.now() + data.expires_in * 1000)
    : null
  const refreshTokenExpiresAt = data.refresh_expires_in
    ? new Date(Date.now() + data.refresh_expires_in * 1000)
    : null

  await pool.query(
    `update public.tiktok_connections
     set access_token = $1, refresh_token = $2,
         access_token_expires_at = $3, refresh_token_expires_at = $4, updated_at = now()
     where user_id = $5`,
    [data.access_token, data.refresh_token ?? conn.refresh_token, accessTokenExpiresAt, refreshTokenExpiresAt, conn.user_id]
  )
  return data.access_token
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

// Poll TikTok's publish status. For PULL_FROM_URL photo posts a draft is ready
// once status reaches SEND_TO_USER_INBOX. FAILED carries a fail_reason we relay.
export async function pollPublishStatus(token, publishId, { attempts = 6, intervalMs = 1500, userId = null } = {}) {
  for (let i = 0; i < attempts; i++) {
    const r = await fetch('https://open.tiktokapis.com/v2/post/publish/status/fetch/', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json; charset=UTF-8',
      },
      body: JSON.stringify({ publish_id: publishId }),
    })
    const data = await r.json()
    const st = data?.data?.status
    logInfo('tiktok.publish.status.poll', {
      userId,
      publishId,
      attempt: i + 1,
      httpStatus: r.status,
      status: st ?? null,
      failReason: data?.data?.fail_reason ?? null,
      tiktokCode: data?.error?.code ?? null,
      tiktokMessage: data?.error?.message ?? null,
      logId: data?.error?.log_id ?? null,
    })
    if (st === 'FAILED') {
      return { failed: true, reason: data?.data?.fail_reason || 'FAILED', status: st }
    }
    if (st === 'SEND_TO_USER_INBOX' || st === 'PUBLISH_COMPLETE') {
      return { failed: false, status: st }
    }
    await sleep(intervalMs)
  }
  // Still processing after our window — treat as accepted, not an error.
  return { failed: false, status: 'PROCESSING' }
}

// Query the creator's posting capabilities. Direct (public) posts must use a
// privacy level the account actually allows; unaudited apps only ever get
// SELF_ONLY back here, which is how we detect "can't post publicly yet".
async function fetchCreatorInfo(token, userId) {
  const r = await fetch('https://open.tiktokapis.com/v2/post/publish/creator_info/query/', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json; charset=UTF-8',
    },
  })
  const data = await r.json()
  logInfo('tiktok.creator_info', {
    userId,
    httpStatus: r.status,
    privacyOptions: data?.data?.privacy_level_options ?? null,
    tiktokCode: data?.error?.code ?? null,
    tiktokMessage: data?.error?.message ?? null,
  })
  if (data?.error && data.error.code && data.error.code !== 'ok') {
    throw new PublishError(data.error.message || 'Could not load TikTok account info', data.error.code, 502)
  }
  return data?.data ?? {}
}

// Core publish flow shared by the on-demand route (POST /api/tiktok/publish)
// and the scheduler worker. Resolves a slideshow's rendered slides, pushes them
// to the tiktok-media bucket, hands the public URLs to TikTok's PULL_FROM_URL
// init, and polls until it lands. `privacy` is 'draft' (MEDIA_UPLOAD -> the
// user's TikTok inbox, default) or 'public' (DIRECT_POST -> live, with TikTok
// auto-adding music). Throws PublishError on expected failures; returns
// { publish_id, status } on success.
export async function publishSlideshowToTikTok({ userId, slideshowId, caption, privacy = 'draft' }) {
  const showRes = await pool.query(
    'select id, name from public.slideshows where id = $1 and user_id = $2',
    [slideshowId, userId]
  )
  if (!showRes.rows[0]) throw new PublishError('Slideshow not found', 'slideshow_not_found', 404)

  const slidesRes = await pool.query(
    `select id, image_url from public.slides
      where slideshow_id = $1 and user_id = $2 and image_url is not null
      order by position asc, created_at asc`,
    [slideshowId, userId]
  )
  if (!slidesRes.rows.length) throw new PublishError('Slideshow has no images', 'no_images', 400)

  const { rows } = await pool.query(
    `select user_id, access_token, refresh_token, access_token_expires_at
     from public.tiktok_connections where user_id = $1`,
    [userId]
  )
  if (!rows.length) throw new PublishError('TikTok not connected', 'tiktok_not_connected', 400)

  const conn = rows[0]
  let token = conn.access_token
  if (conn.access_token_expires_at && new Date(conn.access_token_expires_at) <= new Date()) {
    token = await refreshAccessToken(conn)
  }

  const photoImages = await Promise.all(
    slidesRes.rows.map(async (s) => {
      const signedUrl = await signView(s.image_url, 3600)
      if (!signedUrl) throw Object.assign(new Error('Could not sign image URL'), { slideId: s.id })
      const upstream = await fetch(signedUrl)
      if (!upstream.ok) throw Object.assign(new Error('Could not fetch slide image'), { slideId: s.id })
      const sourceType = upstream.headers.get('content-type') || 'image/png'
      const sourceBuf = Buffer.from(await upstream.arrayBuffer())
      const outBuf = sourceType === 'image/jpeg'
        ? sourceBuf
        : await sharp(sourceBuf).flatten({ background: '#000000' }).jpeg({ quality: 90 }).toBuffer()
      await uploadTikTokImage(s.id, outBuf)
      return `${PUBLIC_BASE_URL}/api/tiktok-media/${s.id}.jpg`
    })
  )

  const title = caption || showRes.rows[0].name || ''
  const isPublic = privacy === 'public'

  let postMode
  let postInfo
  if (isPublic) {
    // Direct post must use a privacy level the account allows. Unaudited apps
    // only get SELF_ONLY, so this is where "public" cleanly fails until the
    // TikTok app passes the Content Posting audit.
    const info = await fetchCreatorInfo(token, userId)
    const options = info.privacy_level_options || []
    if (!options.includes('PUBLIC_TO_EVERYONE')) {
      throw new PublishError(
        'This TikTok app can only post privately (to drafts) until it passes TikTok’s Content Posting audit. Public posting isn’t available yet.',
        'public_not_allowed',
        400
      )
    }
    postMode = 'DIRECT_POST'
    postInfo = {
      title,
      privacy_level: 'PUBLIC_TO_EVERYONE',
      disable_comment: false,
      auto_add_music: true,
    }
  } else {
    postMode = 'MEDIA_UPLOAD'
    postInfo = {
      title,
      privacy_level: 'SELF_ONLY',
    }
  }

  logInfo('tiktok.publish.init.request', {
    userId,
    slideshowId,
    privacy,
    postMode,
    slideCount: photoImages.length,
    firstImageUrl: photoImages[0] ?? null,
  })

  const initRes = await fetch('https://open.tiktokapis.com/v2/post/publish/content/init/', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json; charset=UTF-8',
    },
    body: JSON.stringify({
      post_info: postInfo,
      source_info: {
        source: 'PULL_FROM_URL',
        photo_cover_index: 0,
        photo_images: photoImages,
      },
      post_mode: postMode,
      media_type: 'PHOTO',
    }),
  })
  const initData = await initRes.json()
  logInfo('tiktok.publish.init.response', {
    userId,
    slideshowId,
    httpStatus: initRes.status,
    tiktokCode: initData?.error?.code ?? null,
    tiktokMessage: initData?.error?.message ?? null,
    logId: initData?.error?.log_id ?? null,
    publishId: initData?.data?.publish_id ?? null,
  })
  if (initData?.error && initData.error.code && initData.error.code !== 'ok') {
    logError('tiktok.publish.init.rejected', {
      userId,
      slideshowId,
      tiktokCode: initData.error.code,
      tiktokMessage: initData.error.message,
      logId: initData.error.log_id ?? null,
    })
    throw new PublishError(initData.error.message || 'TikTok rejected the upload', initData.error.code, 502)
  }

  const publishId = initData?.data?.publish_id ?? null
  if (!publishId) {
    logError('tiktok.publish.init.no_publish_id', { userId, slideshowId, initData })
    throw new PublishError('TikTok did not return a publish id', 'no_publish_id', 502)
  }

  // PULL_FROM_URL is async — init success only means "accepted". Poll the status
  // endpoint so we confirm the draft actually landed (or surface the real
  // failure) instead of falsely reporting success.
  const slideIds = slidesRes.rows.map((s) => s.id)
  const status = await pollPublishStatus(token, publishId, { userId })

  deleteTikTokImages(slideIds).catch(() => {})

  if (status.failed) {
    logError('tiktok.publish.failed', { userId, slideshowId, publishId, reason: status.reason, status: status.status })
    throw new PublishError(
      status.reason || 'TikTok failed to download the slideshow images',
      status.reason || 'pull_failed',
      502
    )
  }

  logInfo('tiktok.publish.ok', { userId, slideshowId, publishId, status: status.status })
  return { publish_id: publishId, status: status.status }
}
