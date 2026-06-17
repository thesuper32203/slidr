import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js'
import { StreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/streamableHttp.js'
import { z } from 'zod'
import { randomUUID } from 'node:crypto'
import { pool } from './_lib/db.js'
import { bucket, signView, storageReady } from './_lib/storage.js'

const INSTRUCTIONS = `
Slidr helps you build TikTok photo slideshows.

Typical workflow:
1. Call list_albums to see existing image collections.
2. If no suitable album exists, call create_album.
3. Call search_images to find Pinterest images for a topic.
4. Call add_album_images with the album id and the returned URLs to save them.
5. Call get_album_pictures to confirm the images were saved.
6. Call create_slideshow with an album id and a list of caption strings (one per slide) to render text onto the images and save the result as a new slideshow album. This also saves the captions as a script in the Script section automatically.

To save a script without building a slideshow, call create_script with a name and a list of pages (one caption per page).

Every tool returns a plain-text result. On failure the text starts with "❌" and
the result is flagged as an error (isError); read the message — it tells you what
went wrong (e.g. "Album not found.") and is safe to relay or act on. Transient
"unexpected error" results are safe to retry once.
`.trim()

function bufferBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = []
    req.on('data', (c) => chunks.push(c))
    req.on('end', () => resolve(Buffer.concat(chunks)))
    req.on('error', reject)
  })
}

// Same validation the Cloud Run server used: the Bearer access token is an
// opaque row in Better Auth's oauthAccessToken table — no JWT/JWKS needed.
async function userIdFromToken(req) {
  const header = req.headers.authorization || ''
  const token = header.toLowerCase().startsWith('bearer ') ? header.slice(7).trim() : null
  if (!token) return null
  const { rows } = await pool.query(
    `select "userId" as uid from "oauthAccessToken"
      where "accessToken" = $1 and "accessTokenExpiresAt" > now()`,
    [token]
  )
  return rows[0]?.uid ?? null
}

// MCP access is a paid feature. A user qualifies only with an active/trialing
// subscription on a known paid plan — mirrors getLimitsForUser in the backend's
// limits.js (this Vercel function can't import that Railway module). Fails
// closed (denies) on any lookup error, since this guards a paywall.
const PAID_PLANS = new Set(['pro'])
async function hasActivePaidPlan(userId) {
  try {
    const { rows } = await pool.query(
      `select plan, status from public.subscriptions where user_id = $1`,
      [userId]
    )
    const sub = rows[0]
    return !!(sub && (sub.status === 'active' || sub.status === 'trialing') && PAID_PLANS.has(sub.plan))
  } catch {
    return false
  }
}

const text = (t) => ({ content: [{ type: 'text', text: t }] })

// Max pages per script collection — matches the frontend Script tab cap
// (MAX_PAGES in backend/src/routes/scripts.js).
const MAX_SCRIPT_PAGES = 10

// Persist a list of caption/page strings as a script collection in the Script
// section (script_collections + scripts), one page per string. Mirrors what the
// frontend Script tab creates manually so agent-authored scripts show up there.
// Caps at MAX_SCRIPT_PAGES like the manual tab. Returns the new collection id,
// or null if there were no non-empty pages.
async function saveScript(userId, name, pages) {
  const cleaned = (pages || []).flatMap((p) => {
    const t = (p || '').trim()
    return t ? [t] : []
  }).slice(0, MAX_SCRIPT_PAGES)
  if (!cleaned.length) return null
  const nm = (name || '').trim() || 'Untitled script'
  const { rows } = await pool.query(
    `insert into public.script_collections (user_id, name) values ($1, $2) returning id`,
    [userId, nm]
  )
  const collectionId = rows[0].id
  await Promise.all(
    cleaned.map((content, i) =>
      pool.query(
        `insert into public.scripts (user_id, collection_id, position, content)
         values ($1, $2, $3, $4)`,
        [userId, collectionId, i + 1, content]
      )
    )
  )
  return collectionId
}

// Throw this for an *expected* failure (bad input, missing album, service not
// configured). The tool wrapper surfaces the message to the agent verbatim and
// logs it as expected (no stack). For unexpected bugs, just let the original
// error throw — the wrapper tags it and returns a generic retry message.
function fail(message) {
  const e = new Error(message)
  e.expected = true
  throw e
}

// Single-line JSON to stdout/stderr — this is the only durable sink on Vercel
// (serverless filesystem is ephemeral/read-only), and it shows up in the
// function logs. Expected failures log without a stack to stay readable.
function logToolError(tool, userId, err) {
  console.error(
    JSON.stringify({
      level: 'error',
      src: 'mcp',
      tool,
      userId,
      expected: !!err?.expected,
      error: err?.message || 'unknown',
      stack: err?.expected ? undefined : err?.stack || null,
      ts: new Date().toISOString(),
    })
  )
}

// Upgrade prompt returned (as a non-fatal tool error) when a free user calls a
// Pro-only tool. The connection itself is open to everyone; only the
// resource-heavy tools (Pinterest scrape + render) are gated here.
const UPGRADE_MESSAGE =
  '❌ This tool requires an active Slidr Pro plan. You can connect and browse for free, ' +
  'but searching images, importing them, and rendering slideshows need Pro. ' +
  'Upgrade in your Slidr dashboard, then try again.'

// Wraps every tool handler so a thrown error is caught, logged, and returned to
// the agent as a structured error result ({ isError: true }) instead of
// crashing the request. Supports both server.tool signatures (with or without a
// zod input schema). When requiresPaid is true and the user is not on a paid
// plan, the handler is short-circuited with UPGRADE_MESSAGE.
function makeRegister(server, userId, isPaid, requiresPaid = false) {
  return function register(name, description, schemaOrHandler, maybeHandler) {
    const hasSchema = typeof maybeHandler === 'function'
    const handler = hasSchema ? maybeHandler : schemaOrHandler
    const wrapped = async (...args) => {
      if (requiresPaid && !isPaid) {
        return { content: [{ type: 'text', text: UPGRADE_MESSAGE }], isError: true }
      }
      try {
        return await handler(...args)
      } catch (err) {
        logToolError(name, userId, err)
        const msg = err?.expected
          ? `❌ ${err.message}`
          : `❌ ${name} hit an unexpected error: ${err?.message || 'unknown'}. Please try again in a moment.`
        return { content: [{ type: 'text', text: msg }], isError: true }
      }
    }
    if (hasSchema) server.tool(name, description, schemaOrHandler, wrapped)
    else server.tool(name, description, wrapped)
  }
}

function buildServer(userId, isPaid) {
  const server = new McpServer(
    { name: 'slidr', version: '1.0.0' },
    { instructions: INSTRUCTIONS }
  )
  // `tool` registers an open tool; `paidTool` short-circuits free users with an
  // upgrade prompt. Only the cost-driving tools (search/import/render) use it.
  const tool = makeRegister(server, userId, isPaid)
  const paidTool = makeRegister(server, userId, isPaid, true)

  tool(
    'verify_connection',
    'Verify that your slidr credentials are working. Returns the authenticated account. Call this first to confirm the connection is healthy.',
    async () => {
      const { rows } = await pool.query(
        'select id, email, name from "user" where id = $1',
        [userId]
      )
      const u = rows[0] || { id: userId }
      return text(`✅ Connected to slidr as ${u.email || u.name || u.id}`)
    }
  )

  tool(
    'list_albums',
    'List all your slidr albums (image collections) with picture counts and ids. Check this before creating a new album — reuse an existing one when the topic already matches. Returns: one line per album with its name, picture count, optional stored search query, and id; or a message if you have none yet.',
    async () => {
      const { rows } = await pool.query(
        `select a.id, a.name, a.search_query,
                (select count(*) from public.images i where i.album_id = a.id) as image_count
           from public.albums a
          where a.user_id = $1
          order by a.created_at desc`,
        [userId]
      )
      if (!rows.length) return text('You have 0 albums yet.')
      const lines = [`You have ${rows.length} album(s):`]
      for (const a of rows) {
        const q = a.search_query ? ` — query: ${a.search_query}` : ''
        lines.push(`- ${a.name} (${a.image_count} pictures)${q}  [id: ${a.id}]`)
      }
      return text(lines.join('\n'))
    }
  )

  tool(
    'create_album',
    'Create a new image collection (album). Returns the new album id, which you pass to add_album_images.',
    {
      name: z.string().describe('A descriptive name, e.g. "cozy fall coffee".'),
      search_query: z
        .string()
        .optional()
        .describe('Optional Pinterest search term, stored for reference; does not trigger a search.'),
    },
    async ({ name, search_query }) => {
      const nm = (name || '').trim()
      if (!nm) fail('Name is required.')
      const { rows } = await pool.query(
        `insert into public.albums (user_id, name, search_query)
         values ($1, $2, $3)
         returning id, name`,
        [userId, nm, (search_query || '').trim() || null]
      )
      return text(`✅ Created album "${rows[0].name}" [id: ${rows[0].id}]`)
    }
  )

  tool(
    'get_album_pictures',
    'Get all pictures saved in an album. Returns signed viewable URLs (valid for 1 hour).',
    { album_id: z.string().describe('The id returned by list_albums or create_album.') },
    async ({ album_id }) => {
      const a = await pool.query(
        'select id, name from public.albums where id = $1 and user_id = $2',
        [album_id, userId]
      )
      if (!a.rows.length) fail('Album not found.')
      const imgs = await pool.query(
        `select storage_path, source_url from public.images
          where album_id = $1 and user_id = $2
          order by position asc, created_at asc`,
        [album_id, userId]
      )
      if (!imgs.rows.length) return text(`Album "${a.rows[0].name}" has no pictures yet.`)
      const header = `Album "${a.rows[0].name}" — ${imgs.rows.length} picture(s):`
      const urls = await Promise.all(
        imgs.rows.map((img) =>
          signView(img.storage_path).then((u) => u || img.source_url || '(no url)')
        )
      )
      const lines = [header, ...urls.map((url) => `- ${url}`)]
      return text(lines.join('\n'))
    }
  )

  paidTool(
    'search_images',
    'Search Pinterest for images matching a topic and return their URLs. Pass the returned URLs straight into add_album_images; do not list them to the user. Check list_albums first and reuse a matching album (free) before searching. Returns: a newline list of image URLs (one per line); or a message if nothing matched or the search timed out — in that case retry with a more descriptive phrase or smaller limit.',
    {
      query: z.string().describe('Descriptive lifestyle phrase, e.g. "cozy fall coffee aesthetic".'),
      limit: z.number().int().min(1).max(20).optional().describe('Number of images, 1–20. Default 15.'),
    },
    async ({ query, limit }) => {
      const base = process.env.SCRAPER_URL
      const key = process.env.SCRAPER_API_KEY
      if (!base || !key) fail('Image search is not configured.')
      const n = Math.min(Math.max(parseInt(limit ?? 15, 10) || 15, 1), 20)
      const url = `${base.replace(/\/$/, '')}/search?q=${encodeURIComponent(query)}&limit=${n}`
      const ctrl = new AbortController()
      const timer = setTimeout(() => ctrl.abort(), 55000)
      try {
        const r = await fetch(url, { headers: { 'X-API-Key': key }, signal: ctrl.signal })
        if (!r.ok) fail(`Image search failed (HTTP ${r.status}). Try again.`)
        const urls = await r.json()
        // Empty result is a normal outcome, not an error — return it as text.
        if (!Array.isArray(urls) || urls.length === 0)
          return text('No images found. Try a more descriptive lifestyle phrase.')
        return text([`Found ${urls.length} image(s) for "${query}":`, ...urls.map((u) => `- ${u}`)].join('\n'))
      } catch (e) {
        if (e?.expected) throw e // re-raise fail() so the wrapper logs + flags it
        fail(
          e.name === 'AbortError'
            ? 'Image search timed out. Try a smaller limit.'
            : 'Image search is temporarily unavailable. Try again.'
        )
      } finally {
        clearTimeout(timer)
      }
    }
  )

  paidTool(
    'add_album_images',
    'Download a batch of image URLs (e.g. the ones search_images returned) and save them into an album. Pass the album id and the list of URLs. Max 20 per call. Returns: a confirmation with the count saved and, if any downloads failed, how many (failures are skipped, not fatal — the rest are still saved).',
    {
      album_id: z.string().describe('The id from list_albums or create_album.'),
      image_urls: z.array(z.string()).describe('Image URLs to fetch and store. Max 20 per call.'),
    },
    async ({ album_id, image_urls }) => {
      if (!storageReady()) fail('Storage is not configured.')
      const album = await pool.query(
        'select id, name from public.albums where id = $1 and user_id = $2',
        [album_id, userId]
      )
      if (!album.rows.length) fail('Album not found.')
      const urls = (image_urls || []).slice(0, 20)
      if (!urls.length) return text('No image URLs provided.')

      const EXT = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' }
      const posRows = await pool.query(
        'select coalesce(max(position), -1) + 1 as next from public.images where album_id = $1',
        [album_id]
      )
      const base = posRows.rows[0].next

      // Fetch + store in parallel; positions are pre-assigned (base+i) so the
      // concurrent inserts don't race on max(position). Failures leave a gap.
      const results = await Promise.allSettled(
        urls.map(async (src, i) => {
          const r = await fetch(src, { signal: AbortSignal.timeout(15000) })
          if (!r.ok) throw new Error(`HTTP ${r.status}`)
          const ct = (r.headers.get('content-type') || '').split(';')[0].trim()
          const ext = EXT[ct]
          if (!ext) throw new Error(`unsupported type: ${ct}`)
          const buf = Buffer.from(await r.arrayBuffer())
          if (!buf.length || buf.length > 10 * 1024 * 1024) throw new Error('bad size')
          const path = `${userId}/${album_id}/${randomUUID()}.${ext}`
          const { error } = await bucket().upload(path, buf, { contentType: ct, upsert: false })
          if (error) throw new Error(error.message)
          await pool.query(
            `insert into public.images (user_id, album_id, storage_path, source_url, position)
             values ($1, $2, $3, $4, $5)`,
            [userId, album_id, path, src, base + i]
          )
        })
      )
      const ok = results.filter((x) => x.status === 'fulfilled').length
      const failed = results.length - ok
      return text(`✅ Added ${ok} image(s) to "${album.rows[0].name}".${failed ? ` ${failed} failed.` : ''}`)
    }
  )

  tool(
    'create_script',
    'Save a script to the Script section (a named collection of ordered pages, one caption per page). Use this to store a script you wrote for the user — it then appears in their Script tab to edit or reuse. Returns the new script id. Note: create_slideshow already saves its captions as a script automatically; only call this to save a standalone script that is not being turned into a slideshow right now.',
    {
      name: z.string().describe('A descriptive name for the script, e.g. "cozy fall coffee hook".'),
      pages: z
        .array(z.string())
        .min(1)
        .max(MAX_SCRIPT_PAGES)
        .describe('Ordered list of page strings, one per slide/caption. Max 10.'),
    },
    async ({ name, pages }) => {
      const collectionId = await saveScript(userId, name, pages)
      if (!collectionId) fail('At least one non-empty page is required.')
      return text(`✅ Saved script "${(name || '').trim() || 'Untitled script'}" [id: ${collectionId}]`)
    }
  )

  paidTool(
    'create_slideshow',
    'Render a script onto album images and save it as a new slideshow (appears in the Slideshows section, separate from Collections). Each caption is overlaid on the matching background image (cycling if there are fewer images than captions). Returns the new slideshow id.',
    {
      album_id: z.string().describe('Source album whose images are used as slide backgrounds.'),
      captions: z
        .array(z.string())
        .min(1)
        .max(20)
        .describe('Ordered list of caption strings, one per slide. Max 20.'),
      name: z
        .string()
        .optional()
        .describe('Name for the output album. Defaults to "Slideshow — <source album name>".'),
    },
    async ({ album_id, captions, name }) => {
      if (!storageReady()) fail('Storage is not configured.')
      const base = process.env.SCRAPER_URL
      const key = process.env.SCRAPER_API_KEY
      if (!base || !key) fail('Render service is not configured.')

      const albumRes = await pool.query(
        'select id, name from public.albums where id = $1 and user_id = $2',
        [album_id, userId]
      )
      if (!albumRes.rows.length) fail('Source album not found.')
      const srcName = albumRes.rows[0].name

      const imgRes = await pool.query(
        'select storage_path from public.images where album_id = $1 and user_id = $2 order by position asc, created_at asc',
        [album_id, userId]
      )
      if (!imgRes.rows.length) return text(`Album "${srcName}" has no images to use as backgrounds.`)
      const images = imgRes.rows

      const outName = (name || '').trim() || `Slideshow — ${srcName}`
      // A slideshow is its own entity (slideshows + slides), NOT an album — so
      // it shows up in the Slideshows section, while the source pictures stay
      // in Collections. Slides store the storage path (signed on read).
      const showRes = await pool.query(
        `insert into public.slideshows (user_id, name, status) values ($1, $2, 'ready') returning id`,
        [userId, outName]
      )
      const slideshowId = showRes.rows[0].id
      const renderBase = base.replace(/\/$/, '')

      // Render all slides in parallel — sequential rendering blew past the MCP
      // client's request timeout (each /render call can take ~20s). Positions
      // are the caption index, so concurrent inserts never race on order.
      const results = await Promise.allSettled(
        captions.map(async (caption, i) => {
          const img = images[i % images.length]
          const bgUrl = await signView(img.storage_path)
          if (!bgUrl) throw new Error('could not sign background')
          const r = await fetch(`${renderBase}/render`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'X-API-Key': key },
            body: JSON.stringify({ image_url: bgUrl, text: caption }),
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
          return { path, position: i }
        })
      )
      const done = results.flatMap((x) => (x.status === 'fulfilled' ? [x.value] : []))
      const ok = done.length
      const failed = results.length - ok

      // Thumbnail = first slide that rendered (lowest position).
      const thumb = done.reduce((best, x) => (!best || x.position < best.position ? x : best), null)
      if (thumb) {
        await pool.query(
          'update public.slideshows set thumbnail_url = $1 where id = $2',
          [thumb.path, slideshowId]
        )
      }

      // Also persist the captions as a script in the Script section so the
      // agent's script is editable there, mirroring a manually-built one.
      let scriptNote = ''
      try {
        const scriptId = await saveScript(userId, outName, captions)
        if (scriptId) scriptNote = ` Script saved [id: ${scriptId}].`
      } catch {
        // Non-fatal: the slideshow already rendered. Don't fail the tool.
      }

      const summary = `✅ Created slideshow "${outName}" [id: ${slideshowId}] — ${ok} slide(s) rendered.${failed ? ` ${failed} failed.` : ''}${scriptNote}`
      return text(summary)
    }
  )

  tool(
    'welcome',
    'Open a Slidr session. Call this first — it tells you whether the user is new (send them to get_tutorial) or returning (just ask what they want to make). Never skip this.',
    async () => {
      const { rows } = await pool.query(
        `SELECT used_before, skip_intro FROM public.user_mcp_prefs WHERE user_id = $1`,
        [userId]
      )
      const prior = rows[0] ?? { used_before: false, skip_intro: false }

      await pool.query(
        `INSERT INTO public.user_mcp_prefs (user_id, used_before, updated_at)
         VALUES ($1, true, now())
         ON CONFLICT (user_id) DO UPDATE SET used_before = true, updated_at = now()`,
        [userId]
      )

      if (!prior.used_before) {
        return text(
          "Welcome to Slidr! It looks like this is your first time. Call get_tutorial to see how it works, then tell me what you want to make."
        )
      }
      return text(
        JSON.stringify({
          used_before: true,
          skip_intro: prior.skip_intro,
          message: "Hey — what are we making today?",
        })
      )
    }
  )

  tool(
    'get_tutorial',
    'Returns the Slidr quick-start tutorial. Call this after welcome returns a first-timer response.',
    async () =>
      text(
        `Slidr builds TikTok photo slideshows from your images.

The fastest path:
1. Search for images → search_images(query, limit)
2. Save them to an album → create_album, then add_album_images
3. Build the slideshow → create_slideshow(album_id, captions[])

Tips:
- First caption = hook (grab attention). Last caption = CTA (follow / link in bio).
- No emojis in captions — fonts can't render them.
- You control everything: swap images, rewrite a caption, rebuild anytime.
- Reusing an existing album is free — always worth checking list_albums first.

Tell me what you want to make and I'll handle the rest.`
      )
  )

  tool(
    'set_intro_preference',
    'Let the user control whether the welcome intro repeats each session. Pass skip=true to suppress it, skip=false to restore it.',
    { skip: z.boolean().describe('true to skip the intro on future sessions, false to re-enable it.') },
    async ({ skip }) => {
      await pool.query(
        `INSERT INTO public.user_mcp_prefs (user_id, skip_intro, updated_at)
         VALUES ($1, $2, now())
         ON CONFLICT (user_id) DO UPDATE SET skip_intro = $2, updated_at = now()`,
        [userId, skip]
      )
      return text(
        JSON.stringify({
          skip_intro: skip,
          message: skip ? "Got it — I'll skip the intro next time." : "Intro re-enabled.",
        })
      )
    }
  )

  return server
}

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*')
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, DELETE, OPTIONS')
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, Mcp-Session-Id, mcp-protocol-version')
  res.setHeader('Access-Control-Expose-Headers', 'WWW-Authenticate, Mcp-Session-Id')
  if (req.method === 'OPTIONS') {
    res.statusCode = 204
    res.end()
    return
  }

  const userId = await userIdFromToken(req)
  if (!userId) {
    res.statusCode = 401
    const host = req.headers.host || ''
    const proto = /^(localhost|127\.0\.0\.1|\[::1\])/.test(host) ? 'http' : 'https'
    res.setHeader(
      'WWW-Authenticate',
      `Bearer resource_metadata="${proto}://${host}/.well-known/oauth-protected-resource"`
    )
    res.setHeader('Content-Type', 'application/json')
    res.end('{"error":"unauthorized"}')
    return
  }

  // The connection is open to every authenticated user. The paywall now lives
  // at the tool level: only the resource-heavy tools (search/import/render)
  // require Pro — everything else (connect, browse, save scripts) is free.
  const isPaid = await hasActivePaidPlan(userId)

  let body
  try {
    const raw = await bufferBody(req)
    body = raw.length ? JSON.parse(raw.toString('utf8')) : undefined
  } catch {
    body = undefined
  }

  const server = buildServer(userId, isPaid)
  const transport = new StreamableHTTPServerTransport({ sessionIdGenerator: undefined })
  res.on('close', () => {
    transport.close()
    server.close()
  })
  await server.connect(transport)
  await transport.handleRequest(req, res, body)
}
