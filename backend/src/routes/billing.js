import { Router } from 'express'
import { pool } from '../lib/db.js'
import { getSessionUser } from '../lib/auth.js'
import { stripe, stripeReady } from '../lib/stripe.js'
import { PLANS, planForPriceId } from '../lib/plans.js'
import { getLimitsForUser } from '../lib/limits.js'

export const billingRouter = Router()

const APP_URL = process.env.APP_URL || process.env.BETTER_AUTH_URL || 'http://localhost:4000'

// Prefer the origin the request came from (the site the user is actually on)
// so Checkout/Portal return them to the same domain still authenticated.
function settingsUrl(req) {
  const base = (req.headers.origin || APP_URL).replace(/\/$/, '')
  return `${base}/dashboard/settings`
}

billingRouter.use(async (req, res, next) => {
  try {
    const user = await getSessionUser(req)
    if (!user) return res.status(401).json({ error: 'Unauthorized' })
    req.user = user
    next()
  } catch (e) { next(e) }
})

// GET /api/billing/status — the user's current plan (free if no active sub).
billingRouter.get('/status', async (req, res, next) => {
  try {
    const { rows } = await pool.query(
      `select plan, status, current_period_end from public.subscriptions where user_id = $1`,
      [req.user.id]
    )
    const sub = rows[0]
    // Effective usage caps for the client's plan-aware pre-checks. JSON can't
    // represent Infinity, so unlimited caps are serialized as null.
    const limits = await getLimitsForUser(req.user.id)
    const serialLimits = {}
    for (const [k, v] of Object.entries(limits)) serialLimits[k] = v === Infinity ? null : v

    if (!sub) {
      return res.json({ plan: 'free', status: 'active', current_period_end: null, limits: serialLimits })
    }
    res.json({
      plan: sub.plan,
      status: sub.status,
      current_period_end: sub.current_period_end,
      limits: serialLimits,
    })
  } catch (e) { next(e) }
})

// Find an existing Stripe customer id for the user, or create one.
async function ensureCustomer(user) {
  const { rows } = await pool.query(
    `select provider_customer_id from public.subscriptions where user_id = $1`,
    [user.id]
  )
  if (rows[0]?.provider_customer_id) return rows[0].provider_customer_id

  const customer = await stripe().customers.create({
    email: user.email || undefined,
    metadata: { userId: user.id },
  })
  await pool.query(
    `insert into public.subscriptions (user_id, provider, provider_customer_id)
       values ($1, 'stripe', $2)
     on conflict (user_id) do update set
       provider = 'stripe',
       provider_customer_id = excluded.provider_customer_id,
       updated_at = now()`,
    [user.id, customer.id]
  )
  return customer.id
}

// POST /api/billing/checkout { plan } — hosted Checkout session for a paid plan.
billingRouter.post('/checkout', async (req, res, next) => {
  try {
    if (!stripeReady()) return res.status(503).json({ error: 'Billing is not configured' })
    const { plan } = req.body || {}
    const cfg = PLANS[plan]
    if (!cfg) return res.status(400).json({ error: 'Unknown plan' })
    if (!cfg.priceId) return res.status(503).json({ error: `No price configured for ${plan}` })

    const customerId = await ensureCustomer(req.user)
    const session = await stripe().checkout.sessions.create({
      mode: 'subscription',
      customer: customerId,
      client_reference_id: req.user.id,
      allow_promotion_codes: true,
      line_items: [{ price: cfg.priceId, quantity: 1 }],
      success_url: `${settingsUrl(req)}?billing=success`,
      cancel_url: `${settingsUrl(req)}?billing=cancelled`,
    })
    res.json({ url: session.url })
  } catch (e) { next(e) }
})

// POST /api/billing/portal — Customer Portal for managing/cancelling a sub.
billingRouter.post('/portal', async (req, res, next) => {
  try {
    if (!stripeReady()) return res.status(503).json({ error: 'Billing is not configured' })
    const { rows } = await pool.query(
      `select provider_customer_id from public.subscriptions where user_id = $1`,
      [req.user.id]
    )
    const customerId = rows[0]?.provider_customer_id
    if (!customerId) return res.status(400).json({ error: 'No billing account found' })

    const session = await stripe().billingPortal.sessions.create({
      customer: customerId,
      return_url: settingsUrl(req),
    })
    res.json({ url: session.url })
  } catch (e) { next(e) }
})

// Upsert a subscription row from a Stripe Subscription object.
async function upsertFromSubscription(sub) {
  const priceId = sub.items?.data?.[0]?.price?.id
  const plan = planForPriceId(priceId) || 'free'
  const periodEnd = sub.current_period_end
    ? new Date(sub.current_period_end * 1000)
    : null
  await pool.query(
    `update public.subscriptions
       set provider = 'stripe', provider_subscription_id = $1, plan = $2, status = $3,
           current_period_end = $4, updated_at = now()
     where provider_customer_id = $5`,
    [sub.id, plan, sub.status, periodEnd, sub.customer]
  )
}

// Raw-body webhook handler — mounted in index.js with express.raw, NOT here,
// because Stripe signature verification needs the unparsed request body.
export async function handleStripeWebhook(req, res) {
  const secret = process.env.STRIPE_WEBHOOK_SECRET
  if (!stripeReady() || !secret) return res.status(503).json({ error: 'Billing is not configured' })

  let event
  try {
    event = stripe().webhooks.constructEvent(req.body, req.headers['stripe-signature'], secret)
  } catch (err) {
    return res.status(400).json({ error: `Webhook signature verification failed: ${err.message}` })
  }

  try {
    switch (event.type) {
      case 'checkout.session.completed': {
        const session = event.data.object
        if (session.subscription) {
          const sub = await stripe().subscriptions.retrieve(session.subscription)
          await upsertFromSubscription(sub)
        }
        break
      }
      case 'customer.subscription.updated':
      case 'customer.subscription.deleted': {
        await upsertFromSubscription(event.data.object)
        break
      }
      default:
        break
    }
    res.json({ received: true })
  } catch (e) {
    res.status(500).json({ error: e.message })
  }
}
