import { fileURLToPath } from 'node:url'
import { dirname, resolve } from 'node:path'
import dotenv from 'dotenv'

// Local dev: reuse the repo-root .env.local so secrets aren't duplicated.
// On Railway there is no such file and env vars come from the dashboard.
const __dirname = dirname(fileURLToPath(import.meta.url))
dotenv.config({ path: resolve(__dirname, '../../.env.local') })

const express = (await import('express')).default
const cors = (await import('cors')).default
const { pool } = await import('./lib/db.js')
const { logError, describeError } = await import('./lib/logger.js')
const { scriptsRouter } = await import('./routes/scripts.js')
const { albumsRouter } = await import('./routes/albums.js')
const { imagesRouter } = await import('./routes/images.js')
const { slideshowsRouter } = await import('./routes/slideshows.js')
const { tiktokRouter } = await import('./routes/tiktok.js')
const { tiktokMediaRouter } = await import('./routes/tiktok-media.js')
const { scheduledPostsRouter } = await import('./routes/scheduled-posts.js')
const { automationsRouter } = await import('./routes/automations.js')
const { startScheduler } = await import('./lib/scheduler.js')
const { startAutomationScheduler } = await import('./lib/automation-scheduler.js')
const { startSnapshotScheduler } = await import('./lib/snapshot.js')
const { analyticsRouter } = await import('./routes/analytics.js')
const { billingRouter, handleStripeWebhook } = await import('./routes/billing.js')
const { feedbackRouter } = await import('./routes/feedback.js')
const { adminRouter } = await import('./routes/admin.js')

const app = express()

const allowedOrigins = [
  process.env.BETTER_AUTH_URL,
  ...(process.env.CORS_ORIGINS || '').split(','),
  'http://localhost:4000',
  'http://localhost:5173',
].flatMap((o) => {
  const t = o?.trim()
  return t ? [t] : []
})

app.use(cors({
  origin: allowedOrigins,
  credentials: true,
}))
// Stripe webhook needs the raw body for signature verification, so it must be
// registered BEFORE the global JSON parser.
app.post('/api/billing/webhook', express.raw({ type: 'application/json' }), handleStripeWebhook)

app.use(express.json())

// Serve static files (e.g. TikTok URL-prefix verification .txt) from backend/public
// at the Railway domain root, e.g. https://slidr-production.up.railway.app/<file>.txt
app.use(express.static(resolve(__dirname, '../public')))

app.get('/health', async (req, res) => {
  try {
    await pool.query('select 1')
    res.json({ ok: true, db: 'up' })
  } catch (e) {
    res.status(500).json({ ok: false, db: 'down', error: e.message })
  }
})

app.use('/api/scripts', scriptsRouter)
app.use('/api/albums', albumsRouter)
app.use('/api/images', imagesRouter)
app.use('/api/slideshows', slideshowsRouter)
app.use('/api/tiktok', tiktokRouter)
app.use('/api/analytics', analyticsRouter)
app.use('/api/tiktok-media', tiktokMediaRouter)
app.use('/api/scheduled-posts', scheduledPostsRouter)
app.use('/api/automations', automationsRouter)
app.use('/api/billing', billingRouter)
app.use('/api/feedback', feedbackRouter)
app.use('/api/admin', adminRouter)

// Central error handler. Every router forwards thrown/rejected errors here via
// next(e). We log a structured line (with request + user context) and return a
// consistent JSON body: { error: <message>, code: <stable string> }. The
// top-level `error` string is kept for backwards compatibility with the
// existing frontend; `code` is new and lets clients branch without parsing.
// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  const d = describeError(err)
  logError('request_failed', {
    method: req.method,
    path: req.originalUrl,
    userId: req.user?.id || null,
    code: d.code,
    pgCode: d.pgCode,
    status: d.status,
    error: d.message,
    stack: d.stack,
  })
  if (res.headersSent) return
  res.status(d.status).json({ error: d.message, code: d.code })
})

const port = process.env.PORT || 8080
app.listen(port, () => {
  console.log(`slidr-api listening on :${port}`)
  startScheduler()
  startAutomationScheduler()
  startSnapshotScheduler()
})
