import { Router } from 'express'
import { randomBytes } from 'node:crypto'
import sharp from 'sharp'
import { pool } from '../lib/db.js'
import { getSessionUser } from '../lib/auth.js'
import { signView, uploadTikTokImage, deleteTikTokImages } from '../lib/storage.js'
import { isPaidUser } from '../lib/limits.js'
import { logInfo, logError } from '../lib/logger.js'

const PUBLIC_BASE_URL = process.env.TIKTOK_MEDIA_BASE_URL || 'https://slidr-production.up.railway.app'

export const tiktokRouter = Router()

const CLIENT_KEY = process.env.TIKTOK_CLIENT_KEY
const CLIENT_SECRET = process.env.TIKTOK_CLIENT_SECRET
const REDIRECT_URI = process.env.TIKTOK_REDIRECT_URI
const SCOPES = 'user.info.basic,video.publish,video.upload,user.info.stats,video.list'

function requireAuth(router) {
  router.use(async (req, res, next) => {
    try {
      const user = await getSessionUser(req)
      if (!user) return res.status(401).json({ error: 'Unauthorized' })
      req.user = user
      next()
    } catch (e) { next(e) }
  })
}

// GET /api/tiktok/connect — start OAuth flow
tiktokRouter.get('/connect', async (req, res, next) => {
  try {
    const user = await getSessionUser(req)
    if (!user) return res.redirect('/login')

    // TikTok connect/auto-posting is a Pro feature — send free users to upgrade.
    if (!(await isPaidUser(user.id))) {
      return res.redirect('/dashboard/settings?tiktok=upgrade')
    }

    const state = randomBytes(24).toString('hex')
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000)

    await pool.query(
      `insert into public.tiktok_oauth_states (state, user_id, expires_at) values ($1, $2, $3)
       on conflict (state) do nothing`,
      [state, user.id, expiresAt]
    )

    const params = new URLSearchParams({
      client_key: CLIENT_KEY,
      scope: SCOPES,
      response_type: 'code',
      redirect_uri: REDIRECT_URI,
      state,
    })
    res.redirect(`https://www.tiktok.com/v2/auth/authorize/?${params}`)
  } catch (e) { next(e) }
})

// GET /api/tiktok/callback — TikTok redirects here after user approves
tiktokRouter.get('/callback', async (req, res, next) => {
  try {
    const { code, state, error } = req.query

    if (error) return res.redirect('/dashboard/settings?tiktok=denied')

    if (!state || !code) return res.redirect('/dashboard/settings?tiktok=error')

    const { rows: stateRows } = await pool.query(
      `delete from public.tiktok_oauth_states
        where state = $1 and expires_at > now()
        returning user_id`,
      [state]
    )
    if (!stateRows.length) return res.redirect('/dashboard/settings?tiktok=error')
    const userId = stateRows[0].user_id

    // Exchange code for tokens
    const tokenRes = await fetch('https://open.tiktokapis.com/v2/oauth/token/', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        client_key: CLIENT_KEY,
        client_secret: CLIENT_SECRET,
        code,
        grant_type: 'authorization_code',
        redirect_uri: REDIRECT_URI,
      }),
    })
    const tokenData = await tokenRes.json()
    if (tokenData.error) return res.redirect('/dashboard/settings?tiktok=error')

    const { access_token, refresh_token, expires_in, refresh_expires_in, open_id, scope } = tokenData

    // Fetch user info
    const userRes = await fetch(
      'https://open.tiktokapis.com/v2/user/info/?fields=open_id,display_name,avatar_url',
      { headers: { Authorization: `Bearer ${access_token}` } }
    )
    const userData = await userRes.json()
    const info = userData?.data?.user ?? {}

    const accessTokenExpiresAt = expires_in
      ? new Date(Date.now() + expires_in * 1000)
      : null
    const refreshTokenExpiresAt = refresh_expires_in
      ? new Date(Date.now() + refresh_expires_in * 1000)
      : null

    await pool.query(
      `insert into public.tiktok_connections
         (user_id, open_id, username, avatar_url, access_token, refresh_token,
          access_token_expires_at, refresh_token_expires_at, scope, updated_at)
       values ($1,$2,$3,$4,$5,$6,$7,$8,$9,now())
       on conflict (user_id) do update set
         open_id = excluded.open_id,
         username = excluded.username,
         avatar_url = excluded.avatar_url,
         access_token = excluded.access_token,
         refresh_token = excluded.refresh_token,
         access_token_expires_at = excluded.access_token_expires_at,
         refresh_token_expires_at = excluded.refresh_token_expires_at,
         scope = excluded.scope,
         updated_at = now()`,
      [
        userId,
        open_id ?? info.open_id,
        info.display_name ?? null,
        info.avatar_url ?? null,
        access_token,
        refresh_token ?? null,
        accessTokenExpiresAt,
        refreshTokenExpiresAt,
        scope ?? null,
      ]
    )

    res.redirect('/dashboard/settings?tiktok=connected')
  } catch (e) { next(e) }
})

async function refreshAccessToken(conn) {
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
async function pollPublishStatus(token, publishId, { attempts = 6, intervalMs = 1500, userId = null } = {}) {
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

// GET /api/tiktok/stats
tiktokRouter.get('/stats', async (req, res, next) => {
  try {
    const user = await getSessionUser(req)
    if (!user) return res.status(401).json({ error: 'Unauthorized' })

    const { rows } = await pool.query(
      `select user_id, access_token, refresh_token, access_token_expires_at
       from public.tiktok_connections where user_id = $1`,
      [user.id]
    )
    if (!rows.length) return res.json({ connected: false })

    let conn = rows[0]
    let token = conn.access_token
    if (conn.access_token_expires_at && new Date(conn.access_token_expires_at) <= new Date()) {
      token = await refreshAccessToken(conn)
    }

    const statsRes = await fetch(
      'https://open.tiktokapis.com/v2/user/info/?fields=display_name,avatar_url,follower_count,following_count,video_count,likes_count',
      { headers: { Authorization: `Bearer ${token}` } }
    )
    const statsData = await statsRes.json()
    const u = statsData?.data?.user ?? {}

    res.json({
      connected: true,
      username: u.display_name ?? null,
      avatar_url: u.avatar_url ?? null,
      follower_count: u.follower_count ?? null,
      following_count: u.following_count ?? null,
      video_count: u.video_count ?? null,
      likes_count: u.likes_count ?? null,
    })
  } catch (e) { next(e) }
})

// POST /api/tiktok/publish — upload a slideshow to the user's TikTok drafts
tiktokRouter.post('/publish', async (req, res, next) => {
  try {
    const user = await getSessionUser(req)
    if (!user) return res.status(401).json({ error: 'Unauthorized' })

    const { slideshowId, caption } = req.body || {}
    if (!slideshowId) return res.status(400).json({ error: 'slideshowId is required' })

    const showRes = await pool.query(
      'select id, name from public.slideshows where id = $1 and user_id = $2',
      [slideshowId, user.id]
    )
    if (!showRes.rows[0]) return res.status(404).json({ error: 'Slideshow not found' })

    const slidesRes = await pool.query(
      `select id, image_url from public.slides
        where slideshow_id = $1 and user_id = $2 and image_url is not null
        order by position asc, created_at asc`,
      [slideshowId, user.id]
    )
    if (!slidesRes.rows.length) return res.status(400).json({ error: 'Slideshow has no images' })

    const { rows } = await pool.query(
      `select user_id, access_token, refresh_token, access_token_expires_at
       from public.tiktok_connections where user_id = $1`,
      [user.id]
    )
    if (!rows.length) return res.status(400).json({ error: 'TikTok not connected', code: 'tiktok_not_connected' })

    let conn = rows[0]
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

    logInfo('tiktok.publish.init.request', {
      userId: user.id,
      slideshowId,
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
        post_info: {
          title: caption || showRes.rows[0].name || '',
          privacy_level: 'SELF_ONLY',
        },
        source_info: {
          source: 'PULL_FROM_URL',
          photo_cover_index: 0,
          photo_images: photoImages,
        },
        post_mode: 'MEDIA_UPLOAD',
        media_type: 'PHOTO',
      }),
    })
    const initData = await initRes.json()
    logInfo('tiktok.publish.init.response', {
      userId: user.id,
      slideshowId,
      httpStatus: initRes.status,
      tiktokCode: initData?.error?.code ?? null,
      tiktokMessage: initData?.error?.message ?? null,
      logId: initData?.error?.log_id ?? null,
      publishId: initData?.data?.publish_id ?? null,
    })
    if (initData?.error && initData.error.code && initData.error.code !== 'ok') {
      logError('tiktok.publish.init.rejected', {
        userId: user.id,
        slideshowId,
        tiktokCode: initData.error.code,
        tiktokMessage: initData.error.message,
        logId: initData.error.log_id ?? null,
      })
      return res.status(502).json({
        error: initData.error.message || 'TikTok rejected the upload',
        code: initData.error.code,
      })
    }

    const publishId = initData?.data?.publish_id ?? null
    if (!publishId) {
      logError('tiktok.publish.init.no_publish_id', { userId: user.id, slideshowId, initData })
      return res.status(502).json({ error: 'TikTok did not return a publish id' })
    }

    // PULL_FROM_URL is async — init success only means "accepted". Poll the
    // status endpoint so we confirm the draft actually landed (or surface the
    // real failure) instead of falsely reporting success.
    const slideIds = slidesRes.rows.map((s) => s.id)
    const status = await pollPublishStatus(token, publishId, { userId: user.id })

    deleteTikTokImages(slideIds).catch(() => {})

    if (status.failed) {
      logError('tiktok.publish.failed', {
        userId: user.id,
        slideshowId,
        publishId,
        reason: status.reason,
        status: status.status,
      })
      return res.status(502).json({
        error: status.reason || 'TikTok failed to download the slideshow images',
        code: status.reason || 'pull_failed',
        publish_id: publishId,
      })
    }

    logInfo('tiktok.publish.ok', { userId: user.id, slideshowId, publishId, status: status.status })
    res.json({ ok: true, publish_id: publishId, status: status.status })
  } catch (e) { next(e) }
})

// GET /api/tiktok/kpis — aggregate growth metrics from recent videos
tiktokRouter.get('/kpis', async (req, res, next) => {
  try {
    const user = await getSessionUser(req)
    if (!user) return res.status(401).json({ error: 'Unauthorized' })

    const { rows } = await pool.query(
      `select user_id, access_token, refresh_token, access_token_expires_at
       from public.tiktok_connections where user_id = $1`,
      [user.id]
    )
    if (!rows.length) return res.json({ connected: false })

    let conn = rows[0]
    let token = conn.access_token
    if (conn.access_token_expires_at && new Date(conn.access_token_expires_at) <= new Date()) {
      token = await refreshAccessToken(conn)
    }

    const listRes = await fetch(
      'https://open.tiktokapis.com/v2/video/list/?fields=id,view_count,like_count,comment_count,share_count',
      {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json; charset=UTF-8' },
        body: JSON.stringify({ max_count: 20 }),
      }
    )
    const listData = await listRes.json()
    const videos = listData?.data?.videos ?? []

    if (!videos.length) return res.json({ connected: true, no_videos: true })

    const totalViews = videos.reduce((s, v) => s + (v.view_count ?? 0), 0)
    const totalLikes = videos.reduce((s, v) => s + (v.like_count ?? 0), 0)
    const totalComments = videos.reduce((s, v) => s + (v.comment_count ?? 0), 0)
    const totalShares = videos.reduce((s, v) => s + (v.share_count ?? 0), 0)
    const avgViews = Math.round(totalViews / videos.length)
    const engagementRate = totalViews > 0
      ? +((totalLikes + totalComments + totalShares) / totalViews * 100).toFixed(2)
      : 0

    res.json({
      connected: true,
      video_sample: videos.length,
      total_views: totalViews,
      avg_views: avgViews,
      total_likes: totalLikes,
      total_comments: totalComments,
      total_shares: totalShares,
      engagement_rate: engagementRate,
    })
  } catch (e) { next(e) }
})

// GET /api/tiktok/status
tiktokRouter.get('/status', async (req, res, next) => {
  try {
    const user = await getSessionUser(req)
    if (!user) return res.status(401).json({ error: 'Unauthorized' })

    const { rows } = await pool.query(
      `select username, avatar_url from public.tiktok_connections where user_id = $1`,
      [user.id]
    )
    if (!rows.length) return res.json({ connected: false })
    res.json({ connected: true, username: rows[0].username, avatar_url: rows[0].avatar_url })
  } catch (e) { next(e) }
})

// DELETE /api/tiktok/disconnect
tiktokRouter.delete('/disconnect', async (req, res, next) => {
  try {
    const user = await getSessionUser(req)
    if (!user) return res.status(401).json({ error: 'Unauthorized' })

    await pool.query(`delete from public.tiktok_connections where user_id = $1`, [user.id])
    res.json({ ok: true })
  } catch (e) { next(e) }
})
