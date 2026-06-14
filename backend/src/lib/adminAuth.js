import { getSessionUser } from './auth.js'

const ADMIN_EMAIL = 'thesuper2021@gmail.com'

export async function requireAdmin(req, res, next) {
  try {
    const user = await getSessionUser(req)
    if (!user || user.email !== ADMIN_EMAIL) {
      return res.status(403).json({ error: 'Forbidden' })
    }
    req.user = user
    next()
  } catch (e) { next(e) }
}
