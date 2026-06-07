import { pool } from '../_lib/db.js'
import { getSessionUser } from '../_lib/auth.js'
import { bucket, storageReady } from '../_lib/storage.js'

export default async function handler(req, res) {
  const user = await getSessionUser(req)
  if (!user) {
    res.status(401).json({ error: 'Unauthorized' })
    return
  }

  const id = req.query.id

  if (req.method === 'DELETE') {
    const { rows } = await pool.query(
      'select storage_path from public.images where id = $1 and user_id = $2',
      [id, user.id]
    )
    if (!rows[0]) {
      res.status(404).json({ error: 'Image not found' })
      return
    }
    if (storageReady() && rows[0].storage_path) {
      await bucket().remove([rows[0].storage_path])
    }
    await pool.query('delete from public.images where id = $1 and user_id = $2', [id, user.id])
    res.status(204).end()
    return
  }

  res.setHeader('Allow', 'DELETE')
  res.status(405).json({ error: 'Method not allowed' })
}
