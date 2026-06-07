import { pool } from '../_lib/db.js'
import { getSessionUser } from '../_lib/auth.js'
import { bucket, signView, storageReady } from '../_lib/storage.js'
import { readJson } from '../_lib/http.js'

export default async function handler(req, res) {
  const user = await getSessionUser(req)
  if (!user) {
    res.status(401).json({ error: 'Unauthorized' })
    return
  }

  const id = req.query.id
  const { rows: albumRows } = await pool.query(
    `select id, name, search_query, cover_image_url, created_at
       from public.albums where id = $1 and user_id = $2`,
    [id, user.id]
  )
  const album = albumRows[0]
  if (!album) {
    res.status(404).json({ error: 'Album not found' })
    return
  }

  if (req.method === 'GET') {
    const { rows: images } = await pool.query(
      `select id, storage_path, source_url, width, height, position, created_at
         from public.images
        where album_id = $1 and user_id = $2
        order by position asc, created_at asc`,
      [id, user.id]
    )
    const withUrls = await Promise.all(images.map(async (img) => ({
      id: img.id,
      width: img.width,
      height: img.height,
      position: img.position,
      url: img.storage_path ? await signView(img.storage_path) : img.source_url,
    })))
    res.status(200).json({ album, images: withUrls })
    return
  }

  if (req.method === 'PATCH') {
    const body = await readJson(req)
    const name = (body?.name || '').trim()
    if (!name) {
      res.status(400).json({ error: 'Name is required' })
      return
    }
    const { rows } = await pool.query(
      `update public.albums set name = $1, updated_at = now()
        where id = $2 and user_id = $3
       returning id, name, search_query, cover_image_url, created_at`,
      [name, id, user.id]
    )
    res.status(200).json({ album: rows[0] })
    return
  }

  if (req.method === 'DELETE') {
    if (storageReady()) {
      const { rows: imgs } = await pool.query(
        'select storage_path from public.images where album_id = $1 and user_id = $2',
        [id, user.id]
      )
      const paths = imgs.map((i) => i.storage_path).filter(Boolean)
      if (paths.length) await bucket().remove(paths)
    }
    await pool.query('delete from public.albums where id = $1 and user_id = $2', [id, user.id])
    res.status(204).end()
    return
  }

  res.setHeader('Allow', 'GET, PATCH, DELETE')
  res.status(405).json({ error: 'Method not allowed' })
}
