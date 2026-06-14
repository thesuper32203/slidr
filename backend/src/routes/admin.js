import { randomUUID } from 'node:crypto'
import express, { Router } from 'express'
import { pool } from '../lib/db.js'
import { requireAdmin } from '../lib/adminAuth.js'
import { bucket, signView, signViewBatch, storageReady } from '../lib/storage.js'

const EXT = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' }
const MAX_BYTES = 4 * 1024 * 1024

export const adminRouter = Router()

adminRouter.use(requireAdmin)

adminRouter.get('/templates', async (req, res, next) => {
  try {
    const { rows } = await pool.query(
      `select a.id, a.name, a.created_at,
              count(i.id)::int as image_count,
              (select i2.storage_path from public.images i2
                where i2.album_id = a.id
                order by i2.position asc, i2.created_at asc
                limit 1) as preview_path
         from public.albums a
         left join public.images i on i.album_id = a.id
        where a.is_template = true
        group by a.id
        order by a.name asc`
    )
    const paths = rows.flatMap((r) => (r.preview_path ? [r.preview_path] : []))
    const signedMap = await signViewBatch(paths)
    const templates = rows.map((r) => ({
      id: r.id,
      name: r.name,
      created_at: r.created_at,
      image_count: r.image_count,
      preview: r.preview_path ? signedMap[r.preview_path] ?? null : null,
    }))
    res.json({ templates })
  } catch (e) { next(e) }
})

adminRouter.post('/templates', async (req, res, next) => {
  try {
    const name = (req.body?.name || '').trim()
    if (!name) return res.status(400).json({ error: 'Name is required' })
    const { rows } = await pool.query(
      `insert into public.albums (user_id, name, is_template)
       values (null, $1, true)
       returning id, name, created_at`,
      [name]
    )
    res.status(201).json({ template: rows[0] })
  } catch (e) { next(e) }
})

adminRouter.get('/templates/:id', async (req, res, next) => {
  try {
    const { rows } = await pool.query(
      `select id, name, created_at from public.albums where id = $1 and is_template = true`,
      [req.params.id]
    )
    if (!rows[0]) return res.status(404).json({ error: 'Template not found' })

    const { rows: images } = await pool.query(
      `select id, storage_path, width, height, position
         from public.images
        where album_id = $1
        order by position asc, created_at asc`,
      [req.params.id]
    )
    const paths = images.flatMap((i) => (i.storage_path ? [i.storage_path] : []))
    const signedMap = await signViewBatch(paths)
    const withUrls = images.map((img) => ({
      id: img.id,
      width: img.width,
      height: img.height,
      position: img.position,
      url: img.storage_path ? signedMap[img.storage_path] ?? null : null,
    }))
    res.json({ template: rows[0], images: withUrls })
  } catch (e) { next(e) }
})

adminRouter.post(
  '/templates/:id/images',
  express.raw({ type: ['image/jpeg', 'image/png', 'image/webp'], limit: MAX_BYTES + 1024 }),
  async (req, res, next) => {
    try {
      if (!storageReady()) {
        return res.status(503).json({ error: 'Storage not configured.' })
      }
      const { rows: albumRows } = await pool.query(
        `select id from public.albums where id = $1 and is_template = true`,
        [req.params.id]
      )
      if (!albumRows[0]) return res.status(404).json({ error: 'Template not found' })

      const contentType = (req.headers['content-type'] || '').split(';')[0].trim()
      const ext = EXT[contentType]
      if (!ext) return res.status(415).json({ error: 'Only JPG, PNG, or WEBP images are allowed.' })

      const buf = Buffer.isBuffer(req.body) ? req.body : Buffer.alloc(0)
      if (!buf.length) return res.status(400).json({ error: 'Empty file' })
      if (buf.length > MAX_BYTES) return res.status(413).json({ error: 'Image is larger than 4 MB.' })

      const path = `templates/${req.params.id}/${randomUUID()}.${ext}`
      const { error: upErr } = await bucket().upload(path, buf, { contentType, upsert: false })
      if (upErr) return res.status(502).json({ error: `Upload failed: ${upErr.message}` })

      const { rows: posRows } = await pool.query(
        'select coalesce(max(position), -1) + 1 as next from public.images where album_id = $1',
        [req.params.id]
      )
      const { rows } = await pool.query(
        `insert into public.images (user_id, album_id, storage_path, position)
         values (null, $1, $2, $3)
         returning id, position`,
        [req.params.id, path, posRows[0].next]
      )
      res.status(201).json({
        image: { id: rows[0].id, position: rows[0].position, url: await signView(path) },
      })
    } catch (e) { next(e) }
  }
)

adminRouter.delete('/templates/:id', async (req, res, next) => {
  try {
    const { rows } = await pool.query(
      `select id from public.albums where id = $1 and is_template = true`,
      [req.params.id]
    )
    if (!rows[0]) return res.status(404).json({ error: 'Template not found' })

    if (storageReady()) {
      const { rows: imgs } = await pool.query(
        'select storage_path from public.images where album_id = $1',
        [req.params.id]
      )
      const paths = imgs.flatMap((i) => (i.storage_path ? [i.storage_path] : []))
      if (paths.length) await bucket().remove(paths)
    }
    await pool.query('delete from public.albums where id = $1', [req.params.id])
    res.status(204).end()
  } catch (e) { next(e) }
})

adminRouter.delete('/templates/:id/images/:imageId', async (req, res, next) => {
  try {
    const { rows } = await pool.query(
      `select i.storage_path from public.images i
         join public.albums a on a.id = i.album_id
        where i.id = $1 and i.album_id = $2 and a.is_template = true`,
      [req.params.imageId, req.params.id]
    )
    if (!rows[0]) return res.status(404).json({ error: 'Image not found' })
    if (storageReady() && rows[0].storage_path) {
      await bucket().remove([rows[0].storage_path])
    }
    await pool.query('delete from public.images where id = $1', [req.params.imageId])
    res.status(204).end()
  } catch (e) { next(e) }
})
