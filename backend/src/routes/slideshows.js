import { Router } from 'express'
import { pool } from '../lib/db.js'
import { getSessionUser } from '../lib/auth.js'
import { getLimitsForUser, monthlyRenderCount, limitResponse } from '../lib/limits.js'
import { bucket, signViewBatch, storageReady } from '../lib/storage.js'
import { createSlideshowFromScript, BuildError } from '../lib/slideshow-builder.js'

export const slideshowsRouter = Router()

slideshowsRouter.use(async (req, res, next) => {
  try {
    const user = await getSessionUser(req)
    if (!user) return res.status(401).json({ error: 'Unauthorized' })
    req.user = user
    next()
  } catch (e) { next(e) }
})

// Build a slideshow from a script + an ordered list of pictures: each script
// page is rendered onto the matching picture by the Cloud Run /render service,
// the result is stored, and the rendered slides (signed URLs) are returned so
// the wizard can show a 9:16 preview immediately.
slideshowsRouter.post('/', async (req, res, next) => {
  try {
    const scriptId = req.body?.scriptId
    const pictureIds = Array.isArray(req.body?.pictureIds) ? req.body.pictureIds : []

    // Monthly render cap (Cloud Run cost gate). Skip when unlimited (paid).
    const limits = await getLimitsForUser(req.user.id)
    if (limits.rendersPerMonth != null && limits.rendersPerMonth !== Infinity) {
      const used = await monthlyRenderCount(req.user.id)
      if (used >= limits.rendersPerMonth) {
        return limitResponse(res, 'rendersPerMonth', limits.rendersPerMonth,
          `You've used all ${limits.rendersPerMonth} slideshow renders for this month. Upgrade your plan for more.`)
      }
    }

    const built = await createSlideshowFromScript({
      userId: req.user.id,
      scriptId,
      pictureIds,
      name: req.body?.name,
    })

    const signed = await signViewBatch(built.slides.map((d) => d.path))
    const slides = built.slides.map((d) => ({ position: d.position, caption: d.caption, image: signed[d.path] ?? null }))

    res.status(201).json({
      slideshow: { id: built.slideshowId, name: built.name, slide_count: built.slides.length, slides },
      failed: built.failedCount,
    })
  } catch (e) {
    if (e instanceof BuildError) return res.status(e.status).json({ error: e.message, code: e.code })
    next(e)
  }
})

slideshowsRouter.get('/', async (req, res, next) => {
  try {
    const { rows } = await pool.query(
      `select s.id, s.name, s.status, s.thumbnail_url, s.created_at,
              (select count(*) from public.slides sl where sl.slideshow_id = s.id) as slide_count
         from public.slideshows s
        where s.user_id = $1
        order by s.created_at desc`,
      [req.user.id]
    )
    const paths = rows.flatMap((s) => (s.thumbnail_url ? [s.thumbnail_url] : []))
    const signedMap = await signViewBatch(paths)
    const slideshows = rows.map((s) => ({
      id: s.id,
      name: s.name,
      status: s.status,
      slide_count: Number(s.slide_count),
      created_at: s.created_at,
      thumbnail: s.thumbnail_url ? signedMap[s.thumbnail_url] ?? null : null,
    }))
    res.json({ slideshows })
  } catch (e) { next(e) }
})

slideshowsRouter.get('/:id', async (req, res, next) => {
  try {
    const showRes = await pool.query(
      `select id, name, status, created_at
         from public.slideshows where id = $1 and user_id = $2`,
      [req.params.id, req.user.id]
    )
    if (!showRes.rows[0]) return res.status(404).json({ error: 'Slideshow not found' })

    const slidesRes = await pool.query(
      `select id, image_url, caption, position
         from public.slides
        where slideshow_id = $1 and user_id = $2
        order by position asc, created_at asc`,
      [req.params.id, req.user.id]
    )
    const paths = slidesRes.rows.flatMap((s) => (s.image_url ? [s.image_url] : []))
    const signedMap = await signViewBatch(paths)
    const slides = slidesRes.rows.map((s) => ({
      id: s.id,
      caption: s.caption,
      position: s.position,
      image: s.image_url ? signedMap[s.image_url] ?? null : null,
    }))
    res.json({ slideshow: { ...showRes.rows[0], slides } })
  } catch (e) { next(e) }
})


slideshowsRouter.delete('/:id', async (req, res, next) => {
  try {
    const owned = await pool.query(
      'select id from public.slideshows where id = $1 and user_id = $2',
      [req.params.id, req.user.id]
    )
    if (!owned.rows[0]) return res.status(404).json({ error: 'Slideshow not found' })

    if (storageReady()) {
      const { rows: slides } = await pool.query(
        'select image_url from public.slides where slideshow_id = $1 and user_id = $2',
        [req.params.id, req.user.id]
      )
      const paths = slides.flatMap((s) => (s.image_url ? [s.image_url] : []))
      if (paths.length) await bucket().remove(paths)
    }
    await pool.query('delete from public.slides where slideshow_id = $1 and user_id = $2', [req.params.id, req.user.id])
    await pool.query('delete from public.slideshows where id = $1 and user_id = $2', [req.params.id, req.user.id])
    res.status(204).end()
  } catch (e) { next(e) }
})
