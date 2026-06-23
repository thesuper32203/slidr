# Handoff — Earning AI Overviews for slidr.cloud

**Goal:** Get Slidr cited in Google AI Overviews and answer-engine results (ChatGPT, Perplexity, Claude) for TikTok-slideshow queries. **Stay niche to TikTok slideshows** — do NOT broaden to generic "social media marketing" (decided 2026-06-23; the niche is winnable, the broad term is not).

> Read first: vault `logs/2026-06-23-prerender-marketing-and-cleanurls.md` and `logs/2026-06-23-seo-audit-and-p0-fixes.md`. Then `graphify-out/graph.json` for files you'll touch.

---

## Current state (done — do NOT redo)
- ✅ Marketing pages are **statically prerendered** (vite-react-ssg). `/` `/privacy` `/terms` `/mcp` ship real HTML. App routes fall back to `dist/200.html`.
- ✅ Homepage has meta description, canonical, OG/Twitter, `SoftwareApplication` JSON-LD.
- ✅ `robots.txt` (+ Sitemap directive), `sitemap.xml`, `llms.txt` all live as static files in `frontend/public/`.
- ✅ Security headers + **report-only** CSP in `vercel.json`.
- ⚠️ **Vercel routing is fragile** — `vercel.json` MUST keep `"cleanUrls": true` AND catch-all destination `/200` (not `/200.html`). See memory `frontend-prerender-vite-react-ssg.md`.

## Why AI Overviews aren't happening yet
The site is now *legible* to crawlers, but has almost no *content to cite*: one marketing page, no informational/answer content, a brand-new domain with little authority. AI Overviews pull from **indexed, content-rich pages that directly answer questions**. That's the gap to close.

---

## The plan (in priority order)

### 1. Build answer-first content pages (the core work)
Each is a new prerendered route. Target real questions people search in this niche. Write **answer-first**: lead with a 40–60 word direct answer, then expand. This is what AI Overviews extract.

Suggested pages (one route each, add to `frontend/src/App.jsx` routes array as eager + to `vite.config.js` `includedRoutes` whitelist so they prerender):
- `/how-to-make-a-tiktok-slideshow` — step-by-step, lead with concise answer
- `/tiktok-photo-slideshow-ideas` — listicle of formats/hooks that perform
- `/how-to-schedule-tiktok-posts` — covers Slidr's scheduling feature
- `/tiktok-slideshow-vs-video` — comparison (AI Overviews love comparisons)
- `/blog` index + 2–3 posts to start

Each page needs: unique `<title>` + meta description + canonical + OG (currently these are hardcoded in `frontend/index.html` `<head>` — for per-page tags use vite-react-ssg's `<Head>` export, see its docs, so each route emits its own).

### 2. Per-page structured data (JSON-LD)
- Articles/how-tos: `Article` or `BlogPosting` JSON-LD (author, datePublished, headline).
- Keep the homepage `SoftwareApplication`.
- **DO NOT use FAQPage schema** — Google restricted it to gov/health sites (2023). **DO NOT use HowTo schema** — rich results removed (2023). FAQ/how-to *text* is great for AI; just no FAQ/HowTo markup. JSON-LD only.

### 3. Strengthen the existing FAQ (`frontend/src/components/FAQ.jsx`)
Add the real questions users ask (how long, does it post automatically, draft vs public, music, pricing). Plain Q&A text — feeds AI Overviews. No FAQPage schema.

### 4. Internal linking + sitemap
- Link new pages from the homepage/footer and to each other (descriptive anchor text).
- Add every new route to `frontend/public/sitemap.xml`.

### 5. Get indexed (USER action — not code)
- Google Search Console: add property, submit `https://slidr.cloud/sitemap.xml`, "Request indexing" for each new URL.
- Bing Webmaster Tools: same.

### 6. Authority (slow, ongoing — USER)
Backlinks/mentions: Product Hunt, relevant subreddits/communities, a few guest posts. AI Overviews favor pages with some authority.

---

## Acceptance criteria per new page
- `curl https://slidr.cloud/<page>` returns real prerendered HTML (hundreds of words, has `<h1>`, page-specific `<title>` + meta description).
- Page-specific JSON-LD validates in Google Rich Results Test.
- App routes still 200 with the ~5-word shell (no 404) — re-verify after every `vercel.json`/routing change.
- Build locally (`npm run build --prefix frontend`) and confirm a `dist/<page>.html` is generated before pushing.

## Guardrails (project rules)
- Branch before coding; commit on branch; **don't push to main without explicit approval**.
- After changes: append to `app_log/progress.md`; run `graphify update .`; write a vault `logs/` session log.
- Performance first; no comments unless the WHY is non-obvious; no new abstractions beyond the task.

## Also pending (small, from prior session)
- Flip CSP from `Content-Security-Policy-Report-Only` to enforcing once the live console shows no legitimate violations (one-line `vercel.json` change).
- Re-run Core Web Vitals (PageSpeed was rate-limited during the audit).

## Quick reference — key files
- Routes: `frontend/src/App.jsx` · Entry: `frontend/src/main.jsx`
- Prerender whitelist: `frontend/vite.config.js` (`ssgOptions.includedRoutes`)
- SPA shell generator: `frontend/scripts/make-spa-shell.mjs`
- Static SEO files: `frontend/public/{robots.txt,sitemap.xml,llms.txt}`
- Routing/headers: `vercel.json` (keep `cleanUrls` + `/200` fallback)
- Head tags: `frontend/index.html` (global) — move to per-page `<Head>` for content pages
