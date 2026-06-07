import { pool } from '../_lib/db.js'
import { getSessionUser } from '../_lib/auth.js'

export default async function handler(req, res) {
  const user = await getSessionUser(req)
  if (!user) {
    res.status(401).json({ error: 'Unauthorized' })
    return
  }

  const id = req.query.id

  if (req.method === 'DELETE') {
    const { rowCount } = await pool.query(
      `update public.api_keys set revoked_at = now()
        where id = $1 and user_id = $2 and revoked_at is null`,
      [id, user.id]
    )
    if (!rowCount) {
      res.status(404).json({ error: 'Key not found' })
      return
    }
    res.status(204).end()
    return
  }

  res.setHeader('Allow', 'DELETE')
  res.status(405).json({ error: 'Method not allowed' })
}
