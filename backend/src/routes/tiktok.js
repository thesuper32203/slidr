import { Router } from 'express'
import { randomBytes } from 'node:crypto'
import { pool } from '../lib/db.js'
import { getSessionUser } from '../lib/auth.js'

export const tiktokRouter = Router()

const CLIENT_KEY = process.env.TIKTOK_CLIENT_KEY
const CLIENT_SECRET = process.env.TIKTOK_CLIENT_SECRET
const REDIRECT_URI = process.env.TIKTOK_REDIRECT_URI
const SCOPES = 'user.info.basic,video.publish,video.upload,user.info.stats,video.list'

function requireAuth(router) {
  router.use(async (req, res, next) => {
    try {
      const user = await getSessionUser(req)
      if (!user) return res.status(401).json({ error: 'Unauthorized' })
      req.user = user
      next()
    } catch (e) { next(e) }
  })
}

// GET /api/tiktok/connect — start OAuth flow
tiktokRouter.get('/connect', async (req, res, next) => {
  try {
    const user = await getSessionUser(req)
    if (!user) return res.redirect('/login')

    const state = randomBytes(24).toString('hex')
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000)

    await pool.query(
      `insert into public.tiktok_oauth_states (state, user_id, expires_at) values ($1, $2, $3)
       on conflict (state) do nothing`,
      [state, user.id, expiresAt]
    )

    const params = new URLSearchParams({
      client_key: CLIENT_KEY,
      scope: SCOPES,
      response_type: 'code',
      redirect_uri: REDIRECT_URI,
      state,
    })
    res.redirect(`https://www.tiktok.com/v2/auth/authorize/?${params}`)
  } catch (e) { next(e) }
})

// GET /api/tiktok/callback — TikTok redirects here after user approves
tiktokRouter.get('/callback', async (req, res, next) => {
  try {
    const { code, state, error } = req.query

    if (error) return res.redirect('/dashboard/settings?tiktok=denied')

    if (!state || !code) return res.redirect('/dashboard/settings?tiktok=error')

    const { rows: stateRows } = await pool.query(
      `delete from public.tiktok_oauth_states
        where state = $1 and expires_at > now()
        returning user_id`,
      [state]
    )
    if (!stateRows.length) return res.redirect('/dashboard/settings?tiktok=error')
    const userId = stateRows[0].user_id

    // Exchange code for tokens
    const tokenRes = await fetch('https://open.tiktokapis.com/v2/oauth/token/', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        client_key: CLIENT_KEY,
        client_secret: CLIENT_SECRET,
        code,
        grant_type: 'authorization_code',
        redirect_uri: REDIRECT_URI,
      }),
    })
    const tokenData = await tokenRes.json()
    if (tokenData.error) return res.redirect('/dashboard/settings?tiktok=error')

    const { access_token, refresh_token, expires_in, refresh_expires_in, open_id, scope } = tokenData

    // Fetch user info
    const userRes = await fetch(
      'https://open.tiktokapis.com/v2/user/info/?fields=open_id,display_name,avatar_url',
      { headers: { Authorization: `Bearer ${access_token}` } }
    )
    const userData = await userRes.json()
    const info = userData?.data?.user ?? {}

    const accessTokenExpiresAt = expires_in
      ? new Date(Date.now() + expires_in * 1000)
      : null
    const refreshTokenExpiresAt = refresh_expires_in
      ? new Date(Date.now() + refresh_expires_in * 1000)
      : null

    await pool.query(
      `insert into public.tiktok_connections
         (user_id, open_id, username, avatar_url, access_token, refresh_token,
          access_token_expires_at, refresh_token_expires_at, scope, updated_at)
       values ($1,$2,$3,$4,$5,$6,$7,$8,$9,now())
       on conflict (user_id, open_id) do update set
         username = excluded.username,
         avatar_url = excluded.avatar_url,
         access_token = excluded.access_token,
         refresh_token = excluded.refresh_token,
         access_token_expires_at = excluded.access_token_expires_at,
         refresh_token_expires_at = excluded.refresh_token_expires_at,
         scope = excluded.scope,
         updated_at = now()`,
      [
        userId,
        open_id ?? info.open_id,
        info.display_name ?? null,
        info.avatar_url ?? null,
        access_token,
        refresh_token ?? null,
        accessTokenExpiresAt,
        refreshTokenExpiresAt,
        scope ?? null,
      ]
    )

    res.redirect('/dashboard/dashboard/settings?tiktok=connected')
  } catch (e) { next(e) }
})

// GET /api/tiktok/status
tiktokRouter.get('/status', async (req, res, next) => {
  try {
    const user = await getSessionUser(req)
    if (!user) return res.status(401).json({ error: 'Unauthorized' })

    const { rows } = await pool.query(
      `select open_id, username, avatar_url from public.tiktok_connections
        where user_id = $1 order by created_at asc`,
      [user.id]
    )
    res.json({ accounts: rows })
  } catch (e) { next(e) }
})

// DELETE /api/tiktok/disconnect
tiktokRouter.delete('/disconnect', async (req, res, next) => {
  try {
    const user = await getSessionUser(req)
    if (!user) return res.status(401).json({ error: 'Unauthorized' })

    const { open_id } = req.body ?? {}
    if (!open_id) return res.status(400).json({ error: 'open_id required' })

    await pool.query(
      `delete from public.tiktok_connections where user_id = $1 and open_id = $2`,
      [user.id, open_id]
    )
    res.json({ ok: true })
  } catch (e) { next(e) }
})
