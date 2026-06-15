import { randomUUID } from 'node:crypto'
import { createRequire } from 'node:module'
import { Router } from 'express'
import { pool } from '../lib/db.js'
import { getSessionUser } from '../lib/auth.js'
import { bucket, signView, signViewBatch, storageReady } from '../lib/storage.js'

const require = createRequire(import.meta.url)
const archiver = require('archiver')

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
    if (!storageReady()) return res.status(503).json({ error: 'Storage not configured.' })
    const base = process.env.SCRAPER_URL
    const key = process.env.SCRAPER_API_KEY
    if (!base || !key) return res.status(503).json({ error: 'Render service is not configured.' })

    const scriptId = req.body?.scriptId
    const pictureIds = Array.isArray(req.body?.pictureIds) ? req.body.pictureIds : []
    if (!scriptId || pictureIds.length === 0) {
      return res.status(400).json({ error: 'scriptId and pictureIds are required' })
    }

    // Script collection — templates readable by all, otherwise must be owned.
    const colRes = await pool.query(
      `select id, name, is_template from public.script_collections
        where id = $1 and (user_id = $2 or is_template = true)`,
      [scriptId, req.user.id]
    )
    if (!colRes.rows[0]) return res.status(404).json({ error: 'Script not found' })
    const collection = colRes.rows[0]

    const { rows: pages } = collection.is_template
      ? await pool.query(
          `select content from public.scripts where collection_id = $1
            order by position asc, created_at asc`,
          [scriptId]
        )
      : await pool.query(
          `select content from public.scripts where collection_id = $1 and user_id = $2
            order by position asc, created_at asc`,
          [scriptId, req.user.id]
        )
    if (pages.length === 0) return res.status(400).json({ error: 'Script has no pages' })
    if (pages.length !== pictureIds.length) {
      return res.status(400).json({ error: `This script has ${pages.length} pages; pick ${pages.length} pictures.` })
    }

    // Resolve pictures (owned, or from a template album) and keep request order.
    const { rows: imgRows } = await pool.query(
      `select i.id, i.storage_path, i.source_url
         from public.images i
         join public.albums a on a.id = i.album_id
        where i.id::text = any($1) and (i.user_id = $2 or a.is_template = true)`,
      [pictureIds.map(String), req.user.id]
    )
    const imgById = new Map(imgRows.map((r) => [String(r.id), r]))
    const ordered = pictureIds.map((id) => imgById.get(String(id)))
    if (ordered.some((x) => !x)) return res.status(404).json({ error: 'One or more pictures not found' })

    const name = (req.body?.name || '').trim() || `Slideshow — ${collection.name}`

    const showRes = await pool.query(
      `insert into public.slideshows (user_id, name, status) values ($1, $2, 'ready') returning id`,
      [req.user.id, name]
    )
    const slideshowId = showRes.rows[0].id
    const renderBase = base.replace(/\/$/, '')

    // Render every slide in parallel — each /render can take ~20s, so a
    // sequential loop would risk the request timeout. Position = page index.
    const results = await Promise.allSettled(
      pages.map(async (page, i) => {
        const img = ordered[i]
        const bgUrl = img.storage_path ? await signView(img.storage_path) : img.source_url
        if (!bgUrl) throw new Error('could not resolve background url')
        const caption = page.content || ''
        const r = await fetch(`${renderBase}/render`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'X-API-Key': key },
          body: JSON.stringify({ image_url: bgUrl, text: caption, slide_index: i }),
          signal: AbortSignal.timeout(20000),
        })
        if (!r.ok) throw new Error(`render HTTP ${r.status}`)
        const buf = Buffer.from(await r.arrayBuffer())
        const path = `${req.user.id}/${slideshowId}/${randomUUID()}.jpg`
        const { error: upErr } = await bucket().upload(path, buf, { contentType: 'image/jpeg', upsert: false })
        if (upErr) throw new Error(upErr.message)
        await pool.query(
          'insert into public.slides (user_id, slideshow_id, image_url, caption, position) values ($1, $2, $3, $4, $5)',
          [req.user.id, slideshowId, path, caption, i]
        )
        return { path, caption, position: i }
      })
    )
    const done = results.flatMap((x) => (x.status === 'fulfilled' ? [x.value] : []))
    if (done.length === 0) {
      await pool.query('delete from public.slideshows where id = $1', [slideshowId])
      return res.status(502).json({ error: 'All slides failed to render. Try again.' })
    }

    const thumb = done.reduce((best, x) => (!best || x.position < best.position ? x : best), null)
    if (thumb) {
      await pool.query('update public.slideshows set thumbnail_url = $1 where id = $2', [thumb.path, slideshowId])
    }

    const signed = await signViewBatch(done.map((d) => d.path))
    const slides = done
      .sort((a, b) => a.position - b.position)
      .map((d) => ({ position: d.position, caption: d.caption, image: signed[d.path] ?? null }))

    res.status(201).json({
      slideshow: { id: slideshowId, name, slide_count: done.length, slides },
      failed: results.length - done.length,
    })
  } catch (e) { next(e) }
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

// Stream all slides as a single .zip, ordered and named 01.jpg, 02.jpg, …
slideshowsRouter.get('/:id/download', async (req, res, next) => {
  try {
    if (!storageReady()) return res.status(503).json({ error: 'Storage not configured.' })

    const showRes = await pool.query(
      'select id, name from public.slideshows where id = $1 and user_id = $2',
      [req.params.id, req.user.id]
    )
    if (!showRes.rows[0]) return res.status(404).json({ error: 'Slideshow not found' })

    const { rows: slides } = await pool.query(
      `select image_url, position from public.slides
        where slideshow_id = $1 and user_id = $2
        order by position asc, created_at asc`,
      [req.params.id, req.user.id]
    )
    const paths = slides.flatMap((s) => (s.image_url ? [s.image_url] : []))
    if (paths.length === 0) return res.status(404).json({ error: 'This slideshow has no slides.' })

    const safeName = (showRes.rows[0].name || 'slideshow').replace(/[^a-z0-9-_ ]/gi, '').trim() || 'slideshow'
    res.setHeader('Content-Type', 'application/zip')
    res.setHeader('Content-Disposition', `attachment; filename="${safeName}.zip"`)

    const archive = archiver('zip', { zlib: { level: 0 } }) // JPEGs are already compressed
    archive.on('error', (err) => next(err))
    archive.pipe(res)

    for (let i = 0; i < paths.length; i++) {
      const { data, error } = await bucket().download(paths[i])
      if (error || !data) continue
      const buf = Buffer.from(await data.arrayBuffer())
      const ext = (paths[i].split('.').pop() || 'jpg').toLowerCase()
      archive.append(buf, { name: `${String(i + 1).padStart(2, '0')}.${ext}` })
    }
    await archive.finalize()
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
