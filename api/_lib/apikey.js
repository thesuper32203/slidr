import { createHash } from 'node:crypto'
import { pool } from './db.js'

export async function getApiKeyUser(req) {
  const header = req.headers['authorization'] || ''
  const match = /^Bearer\s+(.+)$/i.exec(header.trim())
  if (!match) return null

  const key = match[1].trim()
  if (!key.startsWith('sk_')) return null

  const keyHash = createHash('sha256').update(key).digest('hex')
  const { rows } = await pool.query(
    `select id, user_id from public.api_keys
      where key_hash = $1 and revoked_at is null
      limit 1`,
    [keyHash]
  )
  if (!rows[0]) return null

  await pool.query('update public.api_keys set last_used_at = now() where id = $1', [rows[0].id])
  return { id: rows[0].user_id }
}
