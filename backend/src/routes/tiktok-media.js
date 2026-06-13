import { Router } from 'express'
import { createHmac } from 'node:crypto'
import sharp from 'sharp'
import { pool } from '../lib/db.js'
import { signView } from '../lib/storage.js'
import { logInfo, logError } from '../lib/logger.js'

export const tiktokMediaRouter = Router()

const SECRET = process.env.BETTER_AUTH_SECRET || ''

// Short-lived HMAC token so only URLs we minted in /api/tiktok/publish are
// fetchable by TikTok's servers (this endpoint has no session auth).
export function signMediaToken(slideId, expiresAt) {
  return createHmac('sha256', SECRET).update(`${slideId}.${expiresAt}`).digest('hex')
}

// GET /api/tiktok-media/:slideId?exp=<ms>&sig=<hmac>
// TikTok pulls slideshow images from here (PULL_FROM_URL requires a verified
// public domain). We must serve the bytes from THIS domain — a 302 to a signed
// *.supabase.co URL sends TikTok's fetcher to an unverified host, which fails
// the async pull silently. So we resolve the slide, fetch the bytes ourselves,
// and stream them back on the verified railway domain.
tiktokMediaRouter.get('/:slideId', async (req, res, next) => {
  try {
    // URL carries a .jpg extension so TikTok's PULL_FROM_URL validator sees a
    // real image URL; the HMAC sig is computed on the bare id, so strip it here.
    const slideId = String(req.params.slideId).replace(/\.jpe?g$/i, '')
    const exp = Number(req.query.exp)
    const sig = String(req.query.sig || '')

    // Who's pulling — TikTok's fetcher has a distinctive UA. Logged so we can
    // confirm in Railway that TikTok actually reached this endpoint at all.
    logInfo('tiktok.media.request', {
      slideId,
      ua: req.get('user-agent') || null,
      ip: req.ip,
    })

    if (!exp || !sig || exp < Date.now()) {
      logError('tiktok.media.bad_token', { slideId, hasExp: !!exp, hasSig: !!sig, expired: exp < Date.now() })
      return res.status(403).end()
    }
    if (sig !== signMediaToken(slideId, exp)) {
      logError('tiktok.media.bad_sig', { slideId })
      return res.status(403).end()
    }

    const { rows } = await pool.query(
      'select image_url from public.slides where id = $1',
      [slideId]
    )
    if (!rows.length || !rows[0].image_url) {
      logError('tiktok.media.not_found', { slideId, hasRow: !!rows.length })
      return res.status(404).end()
    }

    const url = await signView(rows[0].image_url, 3600)
    if (!url) {
      logError('tiktok.media.sign_failed', { slideId, imageUrl: rows[0].image_url })
      return res.status(404).end()
    }

    const upstream = await fetch(url)
    if (!upstream.ok || !upstream.body) {
      logError('tiktok.media.upstream_failed', { slideId, upstreamStatus: upstream.status })
      return res.status(502).end()
    }

    const sourceType = upstream.headers.get('content-type') || 'image/png'
    const sourceBuf = Buffer.from(await upstream.arrayBuffer())

    // TikTok's photo-post API rejects PNG (only JPEG/WebP), and the renderer
    // saves slides as PNG — that's the "photo_pull_failed" cause. Transcode any
    // non-JPEG to JPEG so the pulled bytes are always an accepted format.
    let outBuf = sourceBuf
    if (sourceType !== 'image/jpeg') {
      outBuf = await sharp(sourceBuf).flatten({ background: '#000000' }).jpeg({ quality: 90 }).toBuffer()
    }

    res.setHeader('Content-Type', 'image/jpeg')
    res.setHeader('Content-Length', outBuf.length)
    res.setHeader('Cache-Control', 'public, max-age=3600')

    logInfo('tiktok.media.served', {
      slideId,
      sourceType,
      transcoded: sourceType !== 'image/jpeg',
      bytes: outBuf.length,
    })
    res.end(outBuf)
  } catch (e) { next(e) }
})
