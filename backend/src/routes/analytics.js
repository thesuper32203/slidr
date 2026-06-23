import { Router } from 'express'
import { pool } from '../lib/db.js'
import { getSessionUser } from '../lib/auth.js'
import { snapshotUser } from '../lib/snapshot.js'

export const analyticsRouter = Router()

const RANGE_DAYS = { 7: 7, 30: 30, 90: 90, all: null }

function parseRange(q) {
  const key = String(q ?? 'all')
  return RANGE_DAYS[key] !== undefined ? { key, days: RANGE_DAYS[key] } : { key: 'all', days: null }
}

async function isConnected(userId) {
  const { rowCount } = await pool.query(
    `select 1 from public.tiktok_connections where user_id = $1`,
    [userId]
  )
  return rowCount > 0
}

// Fire-and-forget freshen so "today" + cover links stay current. Never blocks
// the response; errors are swallowed (the daily job is the source of truth).
function freshenInBackground(userId) {
  snapshotUser(userId).catch(() => {})
}

// GET /api/analytics/overview?range=7|30|90|all
analyticsRouter.get('/overview', async (req, res, next) => {
  try {
    const user = await getSessionUser(req)
    if (!user) return res.status(401).json({ error: 'Unauthorized' })
    if (!(await isConnected(user.id))) return res.json({ connected: false })

    freshenInBackground(user.id)
    const { key, days } = parseRange(req.query.range)

    const params = [user.id]
    let dateFilter = ''
    if (days != null) {
      params.push(days)
      dateFilter = `and s.captured_on >= current_date - ($2 || ' days')::interval`
    }

    const { rows: series } = await pool.query(
      `select s.captured_on,
              s.follower_count,
              s.likes_count,
              coalesce(v.total_views, 0)::bigint as views
         from public.tiktok_stat_snapshots s
         left join (
           select captured_on, sum(view_count) as total_views
             from public.tiktok_video_snapshots
            where user_id = $1
            group by captured_on
         ) v on v.captured_on = s.captured_on
        where s.user_id = $1 ${dateFilter}
        order by s.captured_on asc`,
      params
    )

    const { rows: trackingRows } = await pool.query(
      `select min(captured_on) as since from public.tiktok_stat_snapshots where user_id = $1`,
      [user.id]
    )

    // Engagement from the most recent per-video snapshot (cumulative totals).
    const { rows: engRows } = await pool.query(
      `select coalesce(sum(view_count),0)::bigint as views,
              coalesce(sum(like_count),0)::bigint as likes,
              coalesce(sum(comment_count),0)::bigint as comments,
              coalesce(sum(share_count),0)::bigint as shares
         from public.tiktok_video_snapshots
        where user_id = $1
          and captured_on = (select max(captured_on) from public.tiktok_video_snapshots where user_id = $1)`,
      [user.id]
    )
    const eng = engRows[0] || {}
    const engViews = Number(eng.views || 0)
    const engagementRate = engViews > 0
      ? +(((Number(eng.likes) + Number(eng.comments) + Number(eng.shares)) / engViews) * 100).toFixed(2)
      : 0

    // Fallback trend for day one (before 2+ daily snapshots exist): cumulative
    // views/likes by post publish date, derived from create_time on the latest
    // per-video snapshot. Attributes each post's CURRENT totals to its publish
    // date — an estimate of growth, not true per-day accrual. Range-aware.
    const postParams = [user.id]
    let postFilter = ''
    if (days != null) {
      postParams.push(days)
      postFilter = `and create_time >= extract(epoch from (current_date - ($2 || ' days')::interval))`
    }
    const { rows: postRows } = await pool.query(
      `select to_timestamp(create_time)::date as d,
              coalesce(sum(view_count),0)::bigint as views,
              coalesce(sum(like_count),0)::bigint as likes
         from public.tiktok_video_snapshots
        where user_id = $1
          and captured_on = (select max(captured_on) from public.tiktok_video_snapshots where user_id = $1)
          and create_time is not null
          ${postFilter}
        group by d
        order by d asc`,
      postParams
    )
    let cumV = 0, cumL = 0
    const postSeries = postRows.map((r) => {
      cumV += Number(r.views); cumL += Number(r.likes)
      return { date: r.d, views: cumV, likes: cumL, followers: null }
    })

    const first = series[0]
    const last = series[series.length - 1]
    const delta = (a, b) => (a == null || b == null ? null : a - b)
    const kpis = last ? {
      followers: { value: last.follower_count, delta: delta(last.follower_count, first?.follower_count) },
      total_views: { value: Number(last.views), delta: delta(Number(last.views), Number(first?.views ?? 0)) },
      total_likes: { value: last.likes_count, delta: delta(last.likes_count, first?.likes_count) },
      engagement_rate: { value: engagementRate, delta: null },
    } : null

    res.json({
      connected: true,
      range: key,
      tracking_since: trackingRows[0]?.since ?? null,
      series: series.map((r) => ({
        date: r.captured_on,
        followers: r.follower_count,
        likes: r.likes_count,
        views: Number(r.views),
      })),
      post_series: postSeries,
      kpis,
    })
  } catch (e) { next(e) }
})

// GET /api/analytics/posts?range=7|30|90|all&sort=views|engagement|shares
analyticsRouter.get('/posts', async (req, res, next) => {
  try {
    const user = await getSessionUser(req)
    if (!user) return res.status(401).json({ error: 'Unauthorized' })
    if (!(await isConnected(user.id))) return res.json({ connected: false })

    const { key, days } = parseRange(req.query.range)
    const sortKey = String(req.query.sort ?? 'views')
    const orderExpr = { views: 'c.view_count', engagement: 'engagement_rate', shares: 'c.share_count' }[sortKey] || 'c.view_count'

    const params = [user.id]
    let timeFilter = ''
    let baselineFilter = ''
    if (days != null) {
      params.push(days)
      timeFilter = `and create_time >= extract(epoch from (current_date - ($2 || ' days')::interval))`
      baselineFilter = `and captured_on >= current_date - ($2 || ' days')::interval`
    }

    // view_delta = growth over the window: latest view_count minus the earliest
    // snapshot we hold for the post within the range (null until 2+ snapshots).
    const { rows } = await pool.query(
      `with baseline as (
         select distinct on (tiktok_video_id) tiktok_video_id, view_count, captured_on
           from public.tiktok_video_snapshots
          where user_id = $1 ${baselineFilter}
          order by tiktok_video_id, captured_on asc
       )
       select c.tiktok_video_id, c.view_count, c.like_count, c.comment_count, c.share_count,
              c.create_time, c.cover_image_url, c.title, c.video_description, c.share_url,
              case when c.view_count > 0
                   then round(((coalesce(c.like_count,0)+coalesce(c.comment_count,0)+coalesce(c.share_count,0))::numeric / c.view_count) * 100, 2)
                   else 0 end as engagement_rate,
              case when b.captured_on < c.captured_on then c.view_count - b.view_count else null end as view_delta
         from public.tiktok_video_snapshots c
         left join baseline b on b.tiktok_video_id = c.tiktok_video_id
        where c.user_id = $1
          and c.captured_on = (select max(captured_on) from public.tiktok_video_snapshots where user_id = $1)
          ${timeFilter.replaceAll('create_time', 'c.create_time')}
        order by ${orderExpr} desc nulls last`,
      params
    )

    res.json({ connected: true, range: key, sort: sortKey, posts: rows })
  } catch (e) { next(e) }
})

// GET /api/analytics/recent-posts?limit=10
analyticsRouter.get('/recent-posts', async (req, res, next) => {
  try {
    const user = await getSessionUser(req)
    if (!user) return res.status(401).json({ error: 'Unauthorized' })
    if (!(await isConnected(user.id))) return res.json({ connected: false })

    freshenInBackground(user.id)
    const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 10, 1), 30)

    const { rows } = await pool.query(
      `select tiktok_video_id, view_count, like_count, comment_count, share_count,
              create_time, cover_image_url, title, video_description, share_url
         from public.tiktok_video_snapshots
        where user_id = $1
          and captured_on = (select max(captured_on) from public.tiktok_video_snapshots where user_id = $1)
        order by create_time desc nulls last
        limit $2`,
      [user.id, limit]
    )

    res.json({ connected: true, posts: rows })
  } catch (e) { next(e) }
})
