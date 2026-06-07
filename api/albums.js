import { pool } from './_lib/db.js'
import { getSessionUser } from './_lib/auth.js'

async function readJson(req) {
  if (req.body && typeof req.body === 'object') return req.body
  const chunks = []
  for await (const c of req) chunks.push(c)
  const raw = Buffer.concat(chunks).toString('utf8')
  return raw ? JSON.parse(raw) : {}
}

export default async function handler(req, res) {
  const user = await getSessionUser(req)
  if (!user) {
    res.status(401).json({ error: 'Unauthorized' })
    return
  }

  if (req.method === 'GET') {
    const { rows } = await pool.query(
      `select id, name, search_query, cover_image_url, created_at
         from public.albums
        where user_id = $1
        order by created_at desc`,
      [user.id]
    )
    res.status(200).json({ albums: rows })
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
