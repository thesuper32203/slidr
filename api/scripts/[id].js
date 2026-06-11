import { pool } from '../_lib/db.js'
import { getSessionUser } from '../_lib/auth.js'
import { readJson } from '../_lib/http.js'

export default async function handler(req, res) {
  const user = await getSessionUser(req)
  if (!user) {
    res.status(401).json({ error: 'Unauthorized' })
    return
  }

  const id = req.query.id
  const { rows: collectionRows } = await pool.query(
    `select id, name, created_at
       from public.script_collections where id = $1 and user_id = $2`,
    [id, user.id]
  )
  const collection = collectionRows[0]
  if (!collection) {
    res.status(404).json({ error: 'Collection not found' })
    return
  }

  if (req.method === 'GET') {
    const { rows: scripts } = await pool.query(
      `select id, position, content, created_at
         from public.scripts
        where collection_id = $1 and user_id = $2
        order by position asc, created_at asc`,
      [id, user.id]
    )
    res.status(200).json({ collection, scripts })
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
      `update public.script_collections set name = $1, updated_at = now()
        where id = $2 and user_id = $3
       returning id, name, created_at`,
      [name, id, user.id]
    )
    res.status(200).json({ collection: rows[0] })
    return
  }

  if (req.method === 'DELETE') {
    await pool.query('delete from public.script_collections where id = $1 and user_id = $2', [id, user.id])
    res.status(204).end()
    return
  }

  res.setHeader('Allow', 'GET, PATCH, DELETE')
  res.status(405).json({ error: 'Method not allowed' })
}
