import Stripe from 'stripe'

// Lazy singleton mirroring lib/storage.js: null until the secret is configured,
// so the server still boots on Railway/local without Stripe env vars set.
const key = process.env.STRIPE_SECRET_KEY
const client = key ? new Stripe(key) : null

export function stripeReady() {
  return Boolean(client)
}

export function stripe() {
  if (!client) throw new Error('Stripe is not configured (missing STRIPE_SECRET_KEY)')
  return client
}
