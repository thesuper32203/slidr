import { randomUUID } from 'node:crypto'
import { pool } from './db.js'
import { bucket, signView, storageReady } from './storage.js'

// Thrown for expected, user-facing build failures (bad script/picture ids,
// render service down…). Carries a stable `code` + HTTP `status` so callers
// can answer a client or just log it, depending on who's calling.
export class BuildError extends Error {
  constructor(message, code, status = 400) {
    super(message)
    this.name = 'BuildError'
    this.code = code
    this.status = status
  }
}

// Builds a slideshow from an optional script + an ordered list of pictures:
// each script page is rendered onto the matching picture by the Cloud Run
// /render service, the rendered slide is stored, and the slideshow + slides
// rows are created. Shared by the manual "create slideshow" route and the
// automation worker.
export async function createSlideshowFromScript({ userId, scriptId, pictureIds, name }) {
  if (!storageReady()) throw new BuildError('Storage not configured.', 'STORAGE_NOT_CONFIGURED', 503)
  const base = process.env.SCRAPER_URL
  const key = process.env.SCRAPER_API_KEY
  if (!base || !key) throw new BuildError('Render service is not configured.', 'RENDER_NOT_CONFIGURED', 503)
  if (!pictureIds?.length) throw new BuildError('pictureIds are required', 'NO_PICTURES')

  // Script is optional: when omitted, each picture becomes a caption-free slide.
  let collection = null
  let pages
  if (scriptId) {
    const colRes = await pool.query(
      `select id, name, is_template from public.script_collections
        where id = $1 and (user_id = $2 or is_template = true)`,
      [scriptId, userId]
    )
    if (!colRes.rows[0]) throw new BuildError('Script not found', 'SCRIPT_NOT_FOUND', 404)
    collection = colRes.rows[0]

    const result = collection.is_template
      ? await pool.query(
          `select content from public.scripts where collection_id = $1
            order by position asc, created_at asc`,
          [scriptId]
        )
      : await pool.query(
          `select content from public.scripts where collection_id = $1 and user_id = $2
            order by position asc, created_at asc`,
          [scriptId, userId]
        )
    pages = result.rows
    if (pages.length === 0) throw new BuildError('Script has no pages', 'SCRIPT_EMPTY')
    if (pages.length !== pictureIds.length) {
      throw new BuildError(`This script has ${pages.length} pages; pick ${pages.length} pictures.`, 'PAGE_COUNT_MISMATCH')
    }
  } else {
    pages = pictureIds.map(() => ({ content: '' }))
  }

  // Resolve pictures (owned, or from a template album) and keep request order.
  const { rows: imgRows } = await pool.query(
    `select i.id, i.storage_path, i.source_url
       from public.images i
       join public.albums a on a.id = i.album_id
      where i.id::text = any($1) and (i.user_id = $2 or a.is_template = true)`,
    [pictureIds.map(String), userId]
  )
  const imgById = new Map(imgRows.map((r) => [String(r.id), r]))
  const ordered = pictureIds.map((id) => imgById.get(String(id)))
  if (ordered.some((x) => !x)) throw new BuildError('One or more pictures not found', 'PICTURE_NOT_FOUND', 404)

  const finalName = (name || '').trim() || (collection ? `Slideshow — ${collection.name}` : 'Untitled slideshow')

  const showRes = await pool.query(
    `insert into public.slideshows (user_id, name, status) values ($1, $2, 'ready') returning id`,
    [userId, finalName]
  )
  const slideshowId = showRes.rows[0].id
  const renderBase = base.replace(/\/$/, '')

  // Render every slide in parallel — each /render can take ~20s, so a
  // sequential loop would risk the request timeout. Position = page index.
  const results = await Promise.allSettled(
    pages.map(async (page, i) => {
      const img = ordered[i]
      const bgUrl = img.storage_path ? await signView(img.storage_path) : img.source_url
      if (!bgUrl) throw new Error('could not resolve background url')
      const caption = page.content || ''
      const r = await fetch(`${renderBase}/render`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-API-Key': key },
        body: JSON.stringify({ image_url: bgUrl, text: caption, slide_index: i }),
        signal: AbortSignal.timeout(20000),
      })
      if (!r.ok) throw new Error(`render HTTP ${r.status}`)
      const buf = Buffer.from(await r.arrayBuffer())
      const path = `${userId}/${slideshowId}/${randomUUID()}.jpg`
      const { error: upErr } = await bucket().upload(path, buf, { contentType: 'image/jpeg', upsert: false })
      if (upErr) throw new Error(upErr.message)
      await pool.query(
        'insert into public.slides (user_id, slideshow_id, image_url, caption, position) values ($1, $2, $3, $4, $5)',
        [userId, slideshowId, path, caption, i]
      )
      return { path, caption, position: i }
    })
  )
  const done = results.flatMap((x) => (x.status === 'fulfilled' ? [x.value] : []))
  if (done.length === 0) {
    await pool.query('delete from public.slideshows where id = $1', [slideshowId])
    throw new BuildError('All slides failed to render. Try again.', 'RENDER_FAILED', 502)
  }

  const thumb = done.reduce((best, x) => (!best || x.position < best.position ? x : best), null)
  if (thumb) {
    await pool.query('update public.slideshows set thumbnail_url = $1 where id = $2', [thumb.path, slideshowId])
  }

  return {
    slideshowId,
    name: finalName,
    slides: done.sort((a, b) => a.position - b.position),
    failedCount: results.length - done.length,
  }
}
