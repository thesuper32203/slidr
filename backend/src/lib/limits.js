import { pool } from './db.js'
import { PLANS, isActiveStatus } from './plans.js'

// Lifetime caps for free users. Free accounts (no active paid subscription)
// get these; paid tiers get PLANS[plan].limits via getLimitsForUser.
export const FREE_LIMITS = {
  albums: 5,
  imagesPerAlbum: 10,
  scriptCollections: 3,
  slideshows: 7,
}

// Resolve the usage caps for a user based on their subscription. No row, an
// inactive status, or an unknown plan all fall back to FREE_LIMITS.
export async function getLimitsForUser(userId) {
  try {
    const { rows } = await pool.query(
      `select plan, status from public.subscriptions where user_id = $1`,
      [userId]
    )
    const sub = rows[0]
    if (sub && isActiveStatus(sub.status) && PLANS[sub.plan]) {
      return PLANS[sub.plan].limits
    }
  } catch {
    // On any lookup failure, fail safe to free limits.
  }
  return FREE_LIMITS
}

// 403 payload the frontend recognizes (code: 'LIMIT_REACHED') to show the
// "upgrade your account" prompt instead of a generic error.
export function limitResponse(res, resource, limit, message) {
  return res.status(403).json({
    error: message,
    code: 'LIMIT_REACHED',
    resource,
    limit,
  })
}
