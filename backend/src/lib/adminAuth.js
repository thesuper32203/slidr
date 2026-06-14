import { getSessionUser } from './auth.js'

const ADMIN_EMAILS = new Set(
  (process.env.ADMIN_EMAILS || 'thesuper2021@gmail.com').split(',').map((e) => e.trim())
)

export async function requireAdmin(req, res, next) {
  try {
    const user = await getSessionUser(req)
    if (!user || !ADMIN_EMAILS.has(user.email)) {
      return res.status(403).json({ error: 'Forbidden', debug: { got: user?.email, allowed: [...ADMIN_EMAILS] } })
    }
    req.user = user
    next()
  } catch (e) { next(e) }
}
