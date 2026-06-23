import { pool } from './db.js'
import { refreshAccessToken } from './tiktok-publish.js'
import { logInfo, logError } from './logger.js'

// TikTok only returns current cumulative numbers, so we snapshot daily to build
// history. Upserts are keyed on (user_id, captured_on) — re-running the same day
// refreshes today's row (and the cover_image_url links, which expire ~6 days).
const POLL_MS = Number(process.env.SNAPSHOT_POLL_MS || 6 * 60 * 60 * 1000)
const VIDEO_PAGE = 20
const MAX_PAGES = Number(process.env.SNAPSHOT_MAX_PAGES || 50)
const VIDEO_FIELDS =
  'id,view_count,like_count,comment_count,share_count,create_time,cover_image_url,title,video_description,share_url'

let running = false

async function freshToken(conn) {
  if (conn.access_token_expires_at && new Date(conn.access_token_expires_at) <= new Date()) {
    return refreshAccessToken(conn)
  }
  return conn.access_token
}

async function fetchAllVideos(token) {
  const videos = []
  let cursor = null
  for (let page = 0; page < MAX_PAGES; page++) {
    const body = { max_count: VIDEO_PAGE }
    if (cursor) body.cursor = cursor
    const res = await fetch(
      `https://open.tiktokapis.com/v2/video/list/?fields=${VIDEO_FIELDS}`,
      {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json; charset=UTF-8' },
        body: JSON.stringify(body),
      }
    )
    const data = await res.json()
    if (data?.error && data.error.code && data.error.code !== 'ok') {
      throw new Error(`video/list failed: ${data.error.code} ${data.error.message || ''}`)
    }
    const batch = data?.data?.videos ?? []
    videos.push(...batch)
    if (!data?.data?.has_more || !batch.length) break
    cursor = data.data.cursor
  }
  return videos
}

// Snapshot one connection (row from tiktok_connections). Idempotent for today.
export async function snapshotConnection(conn) {
  const token = await freshToken(conn)

  const infoRes = await fetch(
    'https://open.tiktokapis.com/v2/user/info/?fields=follower_count,following_count,video_count,likes_count',
    { headers: { Authorization: `Bearer ${token}` } }
  )
  const infoData = await infoRes.json()
  const u = infoData?.data?.user ?? {}

  await pool.query(
    `insert into public.tiktok_stat_snapshots
       (user_id, captured_on, follower_count, following_count, video_count, likes_count)
     values ($1, current_date, $2, $3, $4, $5)
     on conflict (user_id, captured_on) do update set
       follower_count = excluded.follower_count,
       following_count = excluded.following_count,
       video_count = excluded.video_count,
       likes_count = excluded.likes_count`,
    [conn.user_id, u.follower_count ?? null, u.following_count ?? null, u.video_count ?? null, u.likes_count ?? null]
  )

  const videos = await fetchAllVideos(token)
  for (const v of videos) {
    await pool.query(
      `insert into public.tiktok_video_snapshots
         (user_id, tiktok_video_id, captured_on, view_count, like_count, comment_count,
          share_count, create_time, cover_image_url, title, video_description, share_url)
       values ($1, $2, current_date, $3, $4, $5, $6, $7, $8, $9, $10, $11)
       on conflict (user_id, tiktok_video_id, captured_on) do update set
         view_count = excluded.view_count,
         like_count = excluded.like_count,
         comment_count = excluded.comment_count,
         share_count = excluded.share_count,
         create_time = excluded.create_time,
         cover_image_url = excluded.cover_image_url,
         title = excluded.title,
         video_description = excluded.video_description,
         share_url = excluded.share_url`,
      [
        conn.user_id, String(v.id), v.view_count ?? null, v.like_count ?? null,
        v.comment_count ?? null, v.share_count ?? null, v.create_time ?? null,
        v.cover_image_url ?? null, v.title ?? null, v.video_description ?? null, v.share_url ?? null,
      ]
    )
  }

  return { videos: videos.length }
}

export async function runAllSnapshots() {
  if (running) return
  running = true
  try {
    const { rows } = await pool.query(
      `select user_id, access_token, refresh_token, access_token_expires_at
         from public.tiktok_connections`
    )
    for (const conn of rows) {
      try {
        const { videos } = await snapshotConnection(conn)
        logInfo('snapshot.user.ok', { userId: conn.user_id, videos })
      } catch (e) {
        logError('snapshot.user.failed', { userId: conn.user_id, error: e?.message ?? String(e) })
      }
    }
  } catch (e) {
    logError('snapshot.run.error', { error: e?.message ?? String(e) })
  } finally {
    running = false
  }
}

// On-demand freshen for a single user (called when the dashboard opens, so
// "today" and cover links are current without waiting for the daily tick).
export async function snapshotUser(userId) {
  const { rows } = await pool.query(
    `select user_id, access_token, refresh_token, access_token_expires_at
       from public.tiktok_connections where user_id = $1`,
    [userId]
  )
  if (!rows.length) return null
  return snapshotConnection(rows[0])
}

export function startSnapshotScheduler() {
  if (process.env.SCHEDULER_DISABLED === '1') {
    console.log('snapshot scheduler disabled (SCHEDULER_DISABLED=1)')
    return
  }
  // Backfill today's snapshot shortly after boot so data exists immediately,
  // then poll. Idempotent upserts make repeated runs safe.
  setTimeout(runAllSnapshots, 10_000)
  setInterval(runAllSnapshots, POLL_MS)
  console.log(`snapshot scheduler started — polling every ${POLL_MS}ms`)
}
