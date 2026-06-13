import { Router } from 'express'
import { createHmac } from 'node:crypto'
import { pool } from '../lib/db.js'
import { signView } from '../lib/storage.js'

export const tiktokMediaRouter = Router()

const SECRET = process.env.BETTER_AUTH_SECRET || ''

// Short-lived HMAC token so only URLs we minted in /api/tiktok/publish are
// fetchable by TikTok's servers (this endpoint has no session auth).
export function signMediaToken(slideId, expiresAt) {
  return createHmac('sha256', SECRET).update(`${slideId}.${expiresAt}`).digest('hex')
}

// GET /api/tiktok-media/:slideId?exp=<ms>&sig=<hmac>
// TikTok pulls slideshow images from here (PULL_FROM_URL requires a verified
// public domain, which signed *.supabase.co URLs are not). We resolve the
// slide, sign its Supabase path, and 302 to the bytes.
tiktokMediaRouter.get('/:slideId', async (req, res, next) => {
  try {
    const { slideId } = req.params
    const exp = Number(req.query.exp)
    const sig = String(req.query.sig || '')

    if (!exp || !sig || exp < Date.now()) return res.status(403).end()
    if (sig !== signMediaToken(slideId, exp)) return res.status(403).end()

    const { rows } = await pool.query(
      'select image_url from public.slides where id = $1',
      [slideId]
    )
    if (!rows.length || !rows[0].image_url) return res.status(404).end()

    const url = await signView(rows[0].image_url, 3600)
    if (!url) return res.status(404).end()

    res.redirect(302, url)
  } catch (e) { next(e) }
})
