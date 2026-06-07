import { randomUUID } from 'node:crypto'
import { pool } from '../../_lib/db.js'
import { getSessionUser } from '../../_lib/auth.js'
import { bucket, signView, storageReady } from '../../_lib/storage.js'
import { rawBody } from '../../_lib/http.js'

const EXT = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' }
const MAX_BYTES = 4 * 1024 * 1024

export default async function handler(req, res) {
  const user = await getSessionUser(req)
  if (!user) {
    res.status(401).json({ error: 'Unauthorized' })
    return
  }
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST')
    res.status(405).json({ error: 'Method not allowed' })
    return
  }
  if (!storageReady()) {
    res.status(503).json({ error: 'Storage not configured (missing SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY).' })
    return
  }

  const albumId = req.query.id
  const { rows: albumRows } = await pool.query(
    'select id from public.albums where id = $1 and user_id = $2',
    [albumId, user.id]
  )
  if (!albumRows[0]) {
    res.status(404).json({ error: 'Album not found' })
    return
  }

  const contentType = (req.headers['content-type'] || '').split(';')[0].trim()
  const ext = EXT[contentType]
  if (!ext) {
    res.status(415).json({ error: 'Only JPG, PNG, or WEBP images are allowed.' })
    return
  }

  const buf = await rawBody(req)
  if (!buf.length) {
    res.status(400).json({ error: 'Empty file' })
    return
  }
  if (buf.length > MAX_BYTES) {
    res.status(413).json({ error: 'Image is larger than 4 MB.' })
    return
  }

  const path = `${user.id}/${albumId}/${randomUUID()}.${ext}`
  const { error: upErr } = await bucket().upload(path, buf, { contentType, upsert: false })
  if (upErr) {
    res.status(502).json({ error: `Upload failed: ${upErr.message}` })
    return
  }

  const { rows: posRows } = await pool.query(
    'select coalesce(max(position), -1) + 1 as next from public.images where album_id = $1',
    [albumId]
  )
  const { rows } = await pool.query(
    `insert into public.images (user_id, album_id, storage_path, position)
     values ($1, $2, $3, $4)
     returning id, position`,
    [user.id, albumId, path, posRows[0].next]
  )

  res.status(201).json({
    image: { id: rows[0].id, position: rows[0].position, url: await signView(path) },
  })
}
