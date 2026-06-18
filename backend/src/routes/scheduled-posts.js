import { Router } from 'express'
import { pool } from '../lib/db.js'
import { getSessionUser } from '../lib/auth.js'
import { isPaidUser } from '../lib/limits.js'
import { signViewBatch } from '../lib/storage.js'

export const scheduledPostsRouter = Router()

scheduledPostsRouter.use(async (req, res, next) => {
  try {
    const user = await getSessionUser(req)
    if (!user) return res.status(401).json({ error: 'Unauthorized' })
    req.user = user
    next()
  } catch (e) { next(e) }
})

// GET /api/scheduled-posts — upcoming + past scheduled posts, soonest first.
scheduledPostsRouter.get('/', async (req, res, next) => {
  try {
    const { rows } = await pool.query(
      `select sp.id, sp.slideshow_id, sp.caption, sp.scheduled_at, sp.status, sp.privacy,
              sp.tiktok_publish_id, sp.error, sp.posted_at, sp.created_at,
              s.name as slideshow_name, s.thumbnail_url
         from public.scheduled_posts sp
         left join public.slideshows s on s.id = sp.slideshow_id
        where sp.user_id = $1
        order by sp.scheduled_at asc`,
      [req.user.id]
    )
    const paths = rows.flatMap((r) => (r.thumbnail_url ? [r.thumbnail_url] : []))
    const signed = await signViewBatch(paths)
    const posts = rows.map((r) => ({
      id: r.id,
      slideshow_id: r.slideshow_id,
      slideshow_name: r.slideshow_name,
      caption: r.caption,
      scheduled_at: r.scheduled_at,
      status: r.status,
      privacy: r.privacy,
      publish_id: r.tiktok_publish_id,
      error: r.error,
      posted_at: r.posted_at,
      thumbnail: r.thumbnail_url ? signed[r.thumbnail_url] ?? null : null,
    }))
    res.json({ posts })
  } catch (e) { next(e) }
})

// POST /api/scheduled-posts — schedule one or more slideshows, each at its own
// time. Body: { items: [{ slideshowId, scheduledAt (ISO), caption? }] }
scheduledPostsRouter.post('/', async (req, res, next) => {
  try {
    if (!(await isPaidUser(req.user.id))) {
      return res.status(403).json({ error: 'Scheduling is a Pro feature.', code: 'upgrade_required' })
    }

    const items = Array.isArray(req.body?.items) ? req.body.items : []
    if (!items.length) return res.status(400).json({ error: 'No posts to schedule' })
    if (items.length > 50) return res.status(400).json({ error: 'Schedule at most 50 posts at once' })

    const cleaned = []
    for (const it of items) {
      const slideshowId = it?.slideshowId
      const when = it?.scheduledAt ? new Date(it.scheduledAt) : null
      if (!slideshowId || !when) {
        return res.status(400).json({ error: 'Each item needs a slideshow and a date/time' })
      }
      if (Number.isNaN(when.getTime())) return res.status(400).json({ error: 'Invalid date/time' })
      if (when.getTime() <= Date.now()) return res.status(400).json({ error: 'Scheduled time must be in the future' })
      cleaned.push({
        slideshowId: String(slideshowId),
        scheduledAt: when.toISOString(),
        caption: (it.caption || '').trim().slice(0, 2000) || null,
        privacy: it.privacy === 'public' ? 'public' : 'draft',
      })
    }

    // Every referenced slideshow must belong to the user.
    const ids = [...new Set(cleaned.map((c) => c.slideshowId))]
    const owned = await pool.query(
      'select id from public.slideshows where id::text = any($1) and user_id = $2',
      [ids, req.user.id]
    )
    const ownedSet = new Set(owned.rows.map((r) => String(r.id)))
    if (ids.some((id) => !ownedSet.has(id))) {
      return res.status(404).json({ error: 'One or more slideshows not found' })
    }

    const inserted = []
    for (const c of cleaned) {
      const { rows } = await pool.query(
        `insert into public.scheduled_posts (user_id, slideshow_id, caption, scheduled_at, privacy, status)
         values ($1, $2, $3, $4, $5, 'pending') returning id`,
        [req.user.id, c.slideshowId, c.caption, c.scheduledAt, c.privacy]
      )
      inserted.push(rows[0].id)
    }
    res.status(201).json({ ok: true, count: inserted.length, ids: inserted })
  } catch (e) { next(e) }
})

// PATCH /api/scheduled-posts/:id — reschedule / edit caption (pending only).
scheduledPostsRouter.patch('/:id', async (req, res, next) => {
  try {
    let when = null
    if (req.body?.scheduledAt != null) {
      when = new Date(req.body.scheduledAt)
      if (Number.isNaN(when.getTime())) return res.status(400).json({ error: 'Invalid date/time' })
      if (when.getTime() <= Date.now()) return res.status(400).json({ error: 'Scheduled time must be in the future' })
    }
    const caption = req.body?.caption != null ? String(req.body.caption).trim().slice(0, 2000) : null

    const { rows } = await pool.query(
      `update public.scheduled_posts
          set scheduled_at = coalesce($1, scheduled_at),
              caption = coalesce($2, caption),
              updated_at = now()
        where id = $3 and user_id = $4 and status = 'pending'
        returning id`,
      [when ? when.toISOString() : null, caption, req.params.id, req.user.id]
    )
    if (!rows[0]) return res.status(404).json({ error: 'Scheduled post not found or already processed' })
    res.json({ ok: true })
  } catch (e) { next(e) }
})

// DELETE /api/scheduled-posts/:id — cancel a pending or failed scheduled post.
scheduledPostsRouter.delete('/:id', async (req, res, next) => {
  try {
    const { rowCount } = await pool.query(
      `delete from public.scheduled_posts
        where id = $1 and user_id = $2 and status in ('pending', 'failed')`,
      [req.params.id, req.user.id]
    )
    if (!rowCount) return res.status(404).json({ error: 'Scheduled post not found or cannot be cancelled' })
    res.status(204).end()
  } catch (e) { next(e) }
})
