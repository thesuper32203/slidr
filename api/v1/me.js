import { pool } from '../_lib/db.js'
import { getApiKeyUser } from '../_lib/apikey.js'

export default async function handler(req, res) {
  const user = await getApiKeyUser(req)
  if (!user) {
    res.status(401).json({ error: 'Invalid or missing API key' })
    return
  }
  const { rows } = await pool.query(
    'select id, email, name from public."user" where id = $1',
    [user.id]
  )
  res.status(200).json({ user: rows[0] || { id: user.id } })
}
