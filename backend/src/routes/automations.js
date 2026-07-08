import { Router } from 'express'
import { pool } from '../lib/db.js'
import { getSessionUser } from '../lib/auth.js'
import { isPaidUser } from '../lib/limits.js'
import { signViewBatch } from '../lib/storage.js'

export const automationsRouter = Router()

automationsRouter.use(async (req, res, next) => {
  try {
    const user = await getSessionUser(req)
    if (!user) return res.status(401).json({ error: 'Unauthorized' })
    req.user = user
    next()
  } catch (e) { next(e) }
})

// GET /api/automations — list with progress + per-day post history.
automationsRouter.get('/', async (req, res, next) => {
  try {
    const { rows } = await pool.query(
      `select au.id, au.name, au.status, au.privacy, au.total_days, au.days_completed,
              au.next_run_at, au.created_at, au.script_collection_ids,
              a.name as album_name, a.cover_image_url
         from public.automations au
         join public.albums a on a.id = au.album_id
        where au.user_id = $1
        order by au.created_at desc`,
      [req.user.id]
    )
    if (rows.length === 0) return res.json({ automations: [] })

    const ids = rows.map((r) => r.id)
    const { rows: postRows } = await pool.query(
      `select sp.automation_id, sp.id, sp.slideshow_id, sp.status, sp.scheduled_at, sp.posted_at, sp.error,
              s.name as slideshow_name, s.thumbnail_url
         from public.scheduled_posts sp
         left join public.slideshows s on s.id = sp.slideshow_id
        where sp.automation_id = any($1)
        order by sp.scheduled_at asc`,
      [ids]
    )

    const coverPaths = rows.flatMap((r) => (r.cover_image_url ? [r.cover_image_url] : []))
    const thumbPaths = postRows.flatMap((r) => (r.thumbnail_url ? [r.thumbnail_url] : []))
    const signed = await signViewBatch([...coverPaths, ...thumbPaths])

    const postsByAutomation = new Map()
    for (const p of postRows) {
      const list = postsByAutomation.get(p.automation_id) || []
      list.push({
        id: p.id,
        slideshow_id: p.slideshow_id,
        slideshow_name: p.slideshow_name,
        status: p.status,
        scheduled_at: p.scheduled_at,
        posted_at: p.posted_at,
        error: p.error,
        thumbnail: p.thumbnail_url ? signed[p.thumbnail_url] ?? null : null,
      })
      postsByAutomation.set(p.automation_id, list)
    }

    const automations = rows.map((r) => ({
      id: r.id,
      name: r.name,
      status: r.status,
      privacy: r.privacy,
      total_days: r.total_days,
      days_completed: r.days_completed,
      next_run_at: r.next_run_at,
      created_at: r.created_at,
      script_count: r.script_collection_ids.length,
      album_name: r.album_name,
      album_thumbnail: r.cover_image_url ? signed[r.cover_image_url] ?? null : null,
      posts: postsByAutomation.get(r.id) || [],
    }))
    res.json({ automations })
  } catch (e) { next(e) }
})

// POST /api/automations — create + activate. Body:
// { albumId, scriptIds: [...] (ordered = rotation order), startAt (ISO), totalDays, privacy, name? }
automationsRouter.post('/', async (req, res, next) => {
  try {
    if (!(await isPaidUser(req.user.id))) {
      return res.status(403).json({ error: 'Automation is a Pro feature.', code: 'upgrade_required' })
    }

    const albumId = req.body?.albumId
    const scriptIds = Array.isArray(req.body?.scriptIds) ? req.body.scriptIds.map(String) : []
    const startAt = req.body?.startAt ? new Date(req.body.startAt) : null
    const totalDays = Number(req.body?.totalDays)
    const privacy = req.body?.privacy === 'public' ? 'public' : 'draft'
    const name = (req.body?.name || '').trim().slice(0, 200) || null

    if (!albumId) return res.status(400).json({ error: 'An album is required' })
    if (scriptIds.length === 0) return res.status(400).json({ error: 'At least one script is required' })
    if (!startAt || Number.isNaN(startAt.getTime())) return res.status(400).json({ error: 'Invalid start date/time' })
    if (startAt.getTime() <= Date.now()) return res.status(400).json({ error: 'Start time must be in the future' })
    if (!Number.isInteger(totalDays) || totalDays < 1 || totalDays > 90) {
      return res.status(400).json({ error: 'Total days must be between 1 and 90' })
    }

    const albumRes = await pool.query(
      `select a.id, count(i.id)::int as photo_count
         from public.albums a
         left join public.images i on i.album_id = a.id
        where a.id = $1 and (a.user_id = $2 or a.is_template = true)
        group by a.id`,
      [albumId, req.user.id]
    )
    if (!albumRes.rows[0]) return res.status(404).json({ error: 'Album not found' })
    if (albumRes.rows[0].photo_count === 0) return res.status(400).json({ error: 'Album has no photos' })

    const scriptRes = await pool.query(
      `select sc.id, count(s.id)::int as page_count
         from public.script_collections sc
         left join public.scripts s on s.collection_id = sc.id
        where sc.id = any($1) and (sc.user_id = $2 or sc.is_template = true)
        group by sc.id`,
      [scriptIds, req.user.id]
    )
    const byId = new Map(scriptRes.rows.map((r) => [String(r.id), r]))
    for (const id of scriptIds) {
      const row = byId.get(id)
      if (!row) return res.status(404).json({ error: 'One or more scripts not found' })
      if (row.page_count === 0) return res.status(400).json({ error: 'One or more scripts has no pages' })
    }

    const { rows } = await pool.query(
      `insert into public.automations
         (user_id, album_id, script_collection_ids, privacy, total_days, next_run_at, name)
       values ($1, $2, $3, $4, $5, $6, $7)
       returning id`,
      [req.user.id, albumId, scriptIds, privacy, totalDays, startAt.toISOString(), name]
    )
    res.status(201).json({ ok: true, id: rows[0].id })
  } catch (e) { next(e) }
})

// PATCH /api/automations/:id — cancel a running automation. Already-generated
// scheduled_posts rows are untouched and still post; only future day
// generation stops.
automationsRouter.patch('/:id', async (req, res, next) => {
  try {
    if (req.body?.status !== 'cancelled') {
      return res.status(400).json({ error: 'Only cancelling is supported' })
    }
    const { rows } = await pool.query(
      `update public.automations
          set status = 'cancelled', updated_at = now()
        where id = $1 and user_id = $2 and status = 'active'
        returning id`,
      [req.params.id, req.user.id]
    )
    if (!rows[0]) return res.status(404).json({ error: 'Automation not found or already finished' })
    res.json({ ok: true })
  } catch (e) { next(e) }
})
