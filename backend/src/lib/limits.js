import { pool } from './db.js'
import { PLANS, isActiveStatus } from './plans.js'

// Caps for free users. albums/imagesPerAlbum/scriptCollections are lifetime
// (storage cost); rendersPerMonth is a per-calendar-month cap on slideshow
// renders (Cloud Run cost), the one consumable that must renew each month.
// Free accounts (no active paid subscription) get these; paid tiers get
// PLANS[plan].limits via getLimitsForUser.
const FREE_LIMITS = {
  albums: 2,
  imagesPerAlbum: 10,
  scriptCollections: 3,
  rendersPerMonth: 4,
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

// True when the user has an active/trialing subscription on a known paid plan
// (currently just Pro). Used to gate paid-only features like TikTok connect.
export async function isPaidUser(userId) {
  try {
    const { rows } = await pool.query(
      `select plan, status from public.subscriptions where user_id = $1`,
      [userId]
    )
    const sub = rows[0]
    return !!(sub && isActiveStatus(sub.status) && PLANS[sub.plan])
  } catch {
    return false
  }
}

// Count a user's slideshow renders in the current calendar month. One row in
// public.slideshows == one create_slideshow/render call, so this is the monthly
// render usage. Used to gate against limits.rendersPerMonth.
export async function monthlyRenderCount(userId) {
  const { rows } = await pool.query(
    `select count(*)::int as count from public.slideshows
       where user_id = $1 and created_at >= date_trunc('month', now())`,
    [userId]
  )
  return rows[0].count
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
