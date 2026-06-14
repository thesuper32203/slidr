import { randomUUID } from 'node:crypto'
import express, { Router } from 'express'
import { pool } from '../lib/db.js'
import { getSessionUser } from '../lib/auth.js'
import { bucket, signView, signViewBatch, storageReady } from '../lib/storage.js'
import { getLimitsForUser, limitResponse } from '../lib/limits.js'

const EXT = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' }
const MAX_BYTES = 4 * 1024 * 1024

export const albumsRouter = Router()

albumsRouter.use(async (req, res, next) => {
  try {
    const user = await getSessionUser(req)
    if (!user) return res.status(401).json({ error: 'Unauthorized' })
    req.user = user
    next()
  } catch (e) { next(e) }
})

async function loadAlbum(req, res, next) {
  try {
    const { rows } = await pool.query(
      `select id, name, search_query, cover_image_url, created_at, is_template
         from public.albums where id = $1 and (user_id = $2 or is_template = true)`,
      [req.params.id, req.user.id]
    )
    if (!rows[0]) return res.status(404).json({ error: 'Album not found' })
    req.album = rows[0]
    next()
  } catch (e) { next(e) }
}

albumsRouter.get('/', async (req, res, next) => {
  try {
    const [{ rows: userRows }, { rows: templateRows }] = await Promise.all([
      pool.query(
        `select a.id, a.name, a.search_query, a.created_at, false as is_template,
                (select i.storage_path from public.images i
                  where i.album_id = a.id
                  order by i.position asc, i.created_at asc
                  limit 1) as preview_path
           from public.albums a
          where a.user_id = $1
          order by a.created_at desc`,
        [req.user.id]
      ),
      pool.query(
        `select a.id, a.name, a.search_query, a.created_at, true as is_template,
                (select i.storage_path from public.images i
                  where i.album_id = a.id
                  order by i.position asc, i.created_at asc
                  limit 1) as preview_path
           from public.albums a
          where a.is_template = true
          order by a.name asc`
      ),
    ])

    const allRows = [...userRows, ...templateRows]
    const paths = allRows.flatMap((a) => (a.preview_path ? [a.preview_path] : []))
    const signedMap = await signViewBatch(paths)
    const albums = allRows.map((a) => ({
      id: a.id,
      name: a.name,
      search_query: a.search_query,
      created_at: a.created_at,
      is_template: a.is_template,
      preview: a.preview_path ? signedMap[a.preview_path] ?? null : null,
    }))
    res.json({ albums })
  } catch (e) { next(e) }
})

albumsRouter.post('/', async (req, res, next) => {
  try {
    const name = (req.body?.name || '').trim()
    if (!name) return res.status(400).json({ error: 'Name is required' })
    const searchQuery = (req.body?.search_query || '').trim() || null

    const { rows: countRows } = await pool.query(
      'select count(*)::int as count from public.albums where user_id = $1',
      [req.user.id]
    )
    const limits = await getLimitsForUser(req.user.id)
    if (countRows[0].count >= limits.albums) {
      return limitResponse(res, 'albums', limits.albums,
        `Your plan allows up to ${limits.albums} albums. Upgrade your plan to get more space.`)
    }

    const { rows } = await pool.query(
      `insert into public.albums (user_id, name, search_query)
       values ($1, $2, $3)
       returning id, name, search_query, cover_image_url, created_at`,
      [req.user.id, name, searchQuery]
    )
    res.status(201).json({ album: rows[0] })
  } catch (e) { next(e) }
})

albumsRouter.get('/:id', loadAlbum, async (req, res, next) => {
  try {
    const { rows: images } = req.album.is_template
      ? await pool.query(
          `select id, storage_path, source_url, width, height, position, created_at
             from public.images
            where album_id = $1
            order by position asc, created_at asc`,
          [req.params.id]
        )
      : await pool.query(
          `select id, storage_path, source_url, width, height, position, created_at
             from public.images
            where album_id = $1 and user_id = $2
            order by position asc, created_at asc`,
          [req.params.id, req.user.id]
        )
    const withUrls = await Promise.all(images.map(async (img) => ({
      id: img.id,
      width: img.width,
      height: img.height,
      position: img.position,
      url: img.storage_path ? await signView(img.storage_path) : img.source_url,
    })))
    res.json({ album: req.album, images: withUrls })
  } catch (e) { next(e) }
})

albumsRouter.patch('/:id', loadAlbum, async (req, res, next) => {
  try {
    if (req.album.is_template) return res.status(403).json({ error: 'Template albums cannot be modified.' })
    const name = (req.body?.name || '').trim()
    if (!name) return res.status(400).json({ error: 'Name is required' })
    const { rows } = await pool.query(
      `update public.albums set name = $1, updated_at = now()
        where id = $2 and user_id = $3
       returning id, name, search_query, cover_image_url, created_at`,
      [name, req.params.id, req.user.id]
    )
    res.json({ album: rows[0] })
  } catch (e) { next(e) }
})

albumsRouter.delete('/:id', loadAlbum, async (req, res, next) => {
  try {
    if (req.album.is_template) return res.status(403).json({ error: 'Template albums cannot be modified.' })
    if (storageReady()) {
      const { rows: imgs } = await pool.query(
        'select storage_path from public.images where album_id = $1 and user_id = $2',
        [req.params.id, req.user.id]
      )
      const paths = imgs.flatMap((i) => (i.storage_path ? [i.storage_path] : []))
      if (paths.length) await bucket().remove(paths)
    }
    await pool.query('delete from public.albums where id = $1 and user_id = $2', [req.params.id, req.user.id])
    res.status(204).end()
  } catch (e) { next(e) }
})

// Binary image upload — raw body (not JSON). Only these content types are read.
albumsRouter.post(
  '/:id/images',
  express.raw({ type: ['image/jpeg', 'image/png', 'image/webp'], limit: MAX_BYTES + 1024 }),
  loadAlbum,
  async (req, res, next) => {
    try {
      if (req.album.is_template) return res.status(403).json({ error: 'Template albums cannot be modified.' })
      if (!storageReady()) {
        return res.status(503).json({ error: 'Storage not configured (missing SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY).' })
      }
      const contentType = (req.headers['content-type'] || '').split(';')[0].trim()
      const ext = EXT[contentType]
      if (!ext) return res.status(415).json({ error: 'Only JPG, PNG, or WEBP images are allowed.' })

      const buf = Buffer.isBuffer(req.body) ? req.body : Buffer.alloc(0)
      if (!buf.length) return res.status(400).json({ error: 'Empty file' })
      if (buf.length > MAX_BYTES) return res.status(413).json({ error: 'Image is larger than 4 MB.' })

      const { rows: imgCountRows } = await pool.query(
        'select count(*)::int as count from public.images where album_id = $1',
        [req.params.id]
      )
      const imgLimits = await getLimitsForUser(req.user.id)
      if (imgCountRows[0].count >= imgLimits.imagesPerAlbum) {
        return limitResponse(res, 'images', imgLimits.imagesPerAlbum,
          `Your plan allows up to ${imgLimits.imagesPerAlbum} pictures per album. Upgrade your plan to get more space.`)
      }

      const path = `${req.user.id}/${req.params.id}/${randomUUID()}.${ext}`
      const { error: upErr } = await bucket().upload(path, buf, { contentType, upsert: false })
      if (upErr) return res.status(502).json({ error: `Upload failed: ${upErr.message}` })

      const { rows: posRows } = await pool.query(
        'select coalesce(max(position), -1) + 1 as next from public.images where album_id = $1',
        [req.params.id]
      )
      const { rows } = await pool.query(
        `insert into public.images (user_id, album_id, storage_path, position)
         values ($1, $2, $3, $4)
         returning id, position`,
        [req.user.id, req.params.id, path, posRows[0].next]
      )
      res.status(201).json({
        image: { id: rows[0].id, position: rows[0].position, url: await signView(path) },
      })
    } catch (e) { next(e) }
  }
)
