// Single source of truth mapping paid plans to their Stripe price + usage caps.
// Plan keys match the marketing pricing page tiers (Starter/Growth/Scale).
// Growth and Scale are effectively unlimited per the pricing copy.
const UNLIMITED = { albums: Infinity, imagesPerAlbum: Infinity, scriptCollections: Infinity, rendersPerMonth: Infinity }

export const PLANS = {
  starter: {
    priceId: process.env.STRIPE_PRICE_STARTER,
    limits: { albums: 30, imagesPerAlbum: 20, scriptCollections: 30, rendersPerMonth: 30 },
  },
  growth: {
    priceId: process.env.STRIPE_PRICE_GROWTH,
    limits: UNLIMITED,
  },
  scale: {
    priceId: process.env.STRIPE_PRICE_SCALE,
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
