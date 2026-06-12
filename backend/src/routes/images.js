import { Router } from 'express'
import { pool } from '../lib/db.js'
import { getSessionUser } from '../lib/auth.js'
import { bucket, storageReady } from '../lib/storage.js'

export const imagesRouter = Router()

imagesRouter.use(async (req, res, next) => {
  try {
    const user = await getSessionUser(req)
    if (!user) return res.status(401).json({ error: 'Unauthorized' })
    req.user = user
    next()
  } catch (e) { next(e) }
})

imagesRouter.delete('/:id', async (req, res, next) => {
  try {
    const { rows } = await pool.query(
      'select storage_path from public.images where id = $1 and user_id = $2',
      [req.params.id, req.user.id]
    )
    if (!rows[0]) return res.status(404).json({ error: 'Image not found' })
    if (storageReady() && rows[0].storage_path) {
      await bucket().remove([rows[0].storage_path])
    }
    await pool.query('delete from public.images where id = $1 and user_id = $2', [req.params.id, req.user.id])
    res.status(204).end()
  } catch (e) { next(e) }
})
