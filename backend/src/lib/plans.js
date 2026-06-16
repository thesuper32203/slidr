// Single source of truth mapping the paid plan to its Stripe price + usage caps.
// One paid plan: Pro, unlimited usage. Free accounts get FREE_LIMITS (limits.js).
const UNLIMITED = { albums: Infinity, imagesPerAlbum: Infinity, scriptCollections: Infinity, rendersPerMonth: Infinity }

export const PLANS = {
  pro: {
    priceId: process.env.STRIPE_PRICE_PRO,
    limits: UNLIMITED,
  },
}

// Reverse lookup: Stripe price id -> plan key, for the webhook.
export function planForPriceId(priceId) {
  for (const [plan, cfg] of Object.entries(PLANS)) {
    if (cfg.priceId && cfg.priceId === priceId) return plan
  }
  return null
}

// Stripe subscription statuses that should unlock paid limits.
export function isActiveStatus(status) {
  return status === 'active' || status === 'trialing'
}
