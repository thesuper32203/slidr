import { pool } from './_lib/db.js'
import { getSessionUser } from './_lib/auth.js'
import { readJson } from './_lib/http.js'

export default async function handler(req, res) {
  const user = await getSessionUser(req)
  if (!user) {
    res.status(401).json({ error: 'Unauthorized' })
    return
  }

  if (req.method === 'GET') {
    const { rows } = await pool.query(
      `select c.id, c.name, c.created_at,
              (select count(*)::int from public.scripts s where s.collection_id = c.id) as page_count
         from public.script_collections c
        where c.user_id = $1
        order by c.created_at desc`,
      [user.id]
    )
    res.status(200).json({ collections: rows })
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
    const { rows: rateRows } = await pool.query(
      `select count(*)::int as cnt from public.script_collections
       where user_id = $1 and created_at > now() - interval '1 minute'`,
      [user.id]
    )
    if (rateRows[0].cnt >= 2) {
      res.status(429).json({ error: 'Rate limit reached. Wait 60 seconds before creating more collections.', code: 'RATE_LIMIT' })
      return
    }
    const { rows } = await pool.query(
      `insert into public.script_collections (user_id, name)
       values ($1, $2)
       returning id, name, created_at`,
      [user.id, name]
    )
    res.status(201).json({ collection: { ...rows[0], page_count: 0 } })
    return
  }

  res.setHeader('Allow', 'GET, POST')
  res.status(405).json({ error: 'Method not allowed' })
}
