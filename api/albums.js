import { pool } from './_lib/db.js'
import { getSessionUser } from './_lib/auth.js'
import { readJson } from './_lib/http.js'
import { signView, signViewBatch } from './_lib/storage.js'

export default async function handler(req, res) {
  const user = await getSessionUser(req)
  if (!user) {
    res.status(401).json({ error: 'Unauthorized' })
    return
  }

  if (req.method === 'GET') {
    const { rows } = await pool.query(
      `select a.id, a.name, a.search_query, a.created_at,
              (select i.storage_path from public.images i
                where i.album_id = a.id
                order by i.position asc, i.created_at asc
                limit 1) as preview_path
         from public.albums a
        where a.user_id = $1
        order by a.created_at desc`,
      [user.id]
    )
    const paths = rows.map((a) => a.preview_path).filter(Boolean)
    const signedMap = await signViewBatch(paths)
    const albums = rows.map((a) => ({
      id: a.id,
      name: a.name,
      search_query: a.search_query,
      created_at: a.created_at,
      preview: a.preview_path ? signedMap[a.preview_path] ?? null : null,
    }))
    res.status(200).json({ albums })
    return
  }

  if (req.method === 'POST') {
    let body
    try {
      body = await readJson(req)
    } catch {
      res.status(400).json({ error: 'Invalid JSON' })
      return
    }
    const name = (body?.name || '').trim()
    if (!name) {
      res.status(400).json({ error: 'Name is required' })
      return
    }
    const searchQuery = (body?.search_query || '').trim() || null
    const { rows: rateRows } = await pool.query(
      `select count(*)::int as cnt from public.albums
       where user_id = $1 and created_at > now() - interval '1 minute'`,
      [user.id]
    )
    if (rateRows[0].cnt >= 3) {
      res.status(429).json({ error: 'Rate limit reached. Wait 60 seconds before creating more albums.', code: 'RATE_LIMIT' })
      return
    }
    const { rows } = await pool.query(
      `insert into public.albums (user_id, name, search_query)
       values ($1, $2, $3)
       returning id, name, search_query, cover_image_url, created_at`,
      [user.id, name, searchQuery]
    )
    res.status(201).json({ album: rows[0] })
    return
  }

  res.setHeader('Allow', 'GET, POST')
  res.status(405).json({ error: 'Method not allowed' })
}
