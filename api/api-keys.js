import { randomBytes, createHash } from 'node:crypto'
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
      `select id, name, prefix, last_used_at, created_at
         from public.api_keys
        where user_id = $1 and revoked_at is null
        order by created_at desc`,
      [user.id]
    )
    res.status(200).json({ keys: rows })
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
    const { rows: countRows } = await pool.query(
      `select count(*)::int as cnt from public.api_keys
       where user_id = $1 and revoked_at is null`,
      [user.id]
    )
    if (countRows[0].cnt >= 4) {
      res.status(409).json({ error: 'Maximum of 4 API keys reached. Delete one to create a new key.', code: 'KEY_LIMIT' })
      return
    }
    const name = (body?.name || '').trim() || 'Default'
    const key = `sk_live_${randomBytes(24).toString('base64url')}`
    const prefix = key.slice(0, 12)
    const keyHash = createHash('sha256').update(key).digest('hex')
    const { rows } = await pool.query(
      `insert into public.api_keys (user_id, name, prefix, key_hash)
       values ($1, $2, $3, $4)
       returning id, name, prefix, created_at`,
      [user.id, name, prefix, keyHash]
    )
    res.status(201).json({ key, apiKey: rows[0] })
    return
  }

  res.setHeader('Allow', 'GET, POST')
  res.status(405).json({ error: 'Method not allowed' })
}
