import { pool } from '../../_lib/db.js'
import { getSessionUser } from '../../_lib/auth.js'
import { readJson } from '../../_lib/http.js'

const MAX_PAGES = 10

export default async function handler(req, res) {
  const user = await getSessionUser(req)
  if (!user) {
    res.status(401).json({ error: 'Unauthorized' })
    return
  }

  const id = req.query.id
  const { rows: collectionRows } = await pool.query(
    'select id from public.script_collections where id = $1 and user_id = $2',
    [id, user.id]
  )
  if (!collectionRows[0]) {
    res.status(404).json({ error: 'Collection not found' })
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
    const content = (body?.content || '').trim()
    if (!content) {
      res.status(400).json({ error: 'Script text is required' })
      return
    }

    const { rows: countRows } = await pool.query(
      'select count(*)::int as count from public.scripts where collection_id = $1 and user_id = $2',
      [id, user.id]
    )
    const count = countRows[0].count
    if (count >= MAX_PAGES) {
      res.status(400).json({ error: `This collection already has the maximum of ${MAX_PAGES} pages` })
      return
    }

    const { rows } = await pool.query(
      `insert into public.scripts (user_id, collection_id, position, content)
       values ($1, $2, $3, $4)
       returning id, position, content, created_at`,
      [user.id, id, count + 1, content]
    )
    res.status(201).json({ script: rows[0] })
    return
  }

  res.setHeader('Allow', 'POST')
  res.status(405).json({ error: 'Method not allowed' })
}
