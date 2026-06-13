import { Resend } from 'resend'

// In-memory rate limit: 1 submission per 60 seconds per IP or user ID
const lastSubmit = new Map()
const RATE_LIMIT_MS = 60_000

function getRateLimitKey(req) {
  return req.user?.id || req.ip || req.headers['x-forwarded-for'] || 'unknown'
}

const express = (await import('express')).default
export const feedbackRouter = express.Router()

feedbackRouter.post('/', async (req, res, next) => {
  try {
    const { message } = req.body
    if (!message || typeof message !== 'string' || !message.trim()) {
      return res.status(400).json({ error: 'Message is required.' })
    }
    if (message.trim().length > 2000) {
      return res.status(400).json({ error: 'Message too long (max 2000 chars).' })
    }

    const key = getRateLimitKey(req)
    const last = lastSubmit.get(key)
    const now = Date.now()
    if (last && now - last < RATE_LIMIT_MS) {
      const waitSec = Math.ceil((RATE_LIMIT_MS - (now - last)) / 1000)
      return res.status(429).json({
        error: `Please wait ${waitSec}s before sending another message.`,
        code: 'RATE_LIMIT',
      })
    }
    lastSubmit.set(key, now)

    if (!process.env.RESEND_API_KEY) {
      console.error('Feedback email failed: RESEND_API_KEY is not set')
      return res.status(500).json({ error: 'Email service is not configured.' })
    }

    const resend = new Resend(process.env.RESEND_API_KEY)
    const userLabel = req.user?.email || req.user?.id || key
    const { error } = await resend.emails.send({
      from: process.env.FEEDBACK_EMAIL_FROM || 'Slidr Feedback <onboarding@resend.dev>',
      to: 'thesuper2021@gmail.com',
      subject: 'Slidr Feedback',
      text: `From: ${userLabel}\n\n${message.trim()}`,
      html: `<p><strong>From:</strong> ${userLabel}</p><p>${message.trim().replace(/\n/g, '<br>')}</p>`,
    })

    if (error) {
      console.error('Feedback email failed:', error)
      return res.status(502).json({ error: 'Could not deliver feedback email.' })
    }

    res.json({ ok: true })
  } catch (e) {
    next(e)
  }
})
