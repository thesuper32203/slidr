# Progress Log

## 2026-07-08 — Automation feature: recurring auto-posted slideshows
- Files changed: backend/src/lib/slideshow-builder.js (new), backend/src/lib/automation-scheduler.js (new), backend/src/routes/automations.js (new), backend/src/routes/slideshows.js, backend/src/index.js, vercel.json, frontend/vite.config.js, frontend/src/components/dashboard/CreateAutomationModal.jsx (new), frontend/src/pages/dashboard/AutomationsPage.jsx (new), frontend/src/App.jsx, frontend/src/components/dashboard/Sidebar.jsx, .claude/launch.json
- New `automations` table (album + ordered script list + total_days/privacy + rotation cursors) and `scheduled_posts.automation_id` (Supabase migration `create_automations_table`).
- Extracted the script+picture render/slide-insert logic out of the `POST /slideshows` route into `createSlideshowFromScript()` in `slideshow-builder.js`, reused by both the manual route and the new automation worker.
- `automation-scheduler.js` polls (same in-process `setInterval` shape as `scheduler.js`) for due automations, rotates sequentially through the chosen scripts and through the album's photos (matching the picked script's page count), builds that day's slideshow, and inserts a `scheduled_posts` row — the existing scheduler then publishes it. No new TikTok publish logic needed.
- `POST/GET/PATCH /api/automations`, Pro-gated like scheduled posts; `PATCH` only supports cancelling (future generation stops, already-generated posts still publish).
- Frontend: new "Automation" nav entry/page, `CreateAutomationModal` (album single-select, ordered multi-script picker, start datetime, total days, reused draft/public toggle).
- Verified end-to-end locally against the live dev backend (dev@slidr.local, Pro): created a 2-script/7-photo automation, confirmed the scheduler generated Day 1's slideshow with the correct photo count, advanced script_cursor/photo_cursor/next_run_at by 1 day, and inserted a pending scheduled_posts row with automation_id set. Cleaned up test rows after.

## 2026-06-24 — SEO: llms.txt, robots disallow, breadcrumbs + sitewide schema
- Files changed: frontend/public/llms.txt, frontend/public/robots.txt, frontend/src/components/SeoHead.jsx, frontend/src/components/ContentLayout.jsx, frontend/styles.css
- (1) llms.txt: added a "Guides and resources" section listing the 4 guides + /blog (AI answer engines read this file).
- (2) robots.txt: Disallow /dashboard, /login, /signup, /onboarding, /admin so crawl budget focuses on indexable content.
- (3) Breadcrumbs: ContentLayout now auto-derives crumbs from path/heading (Home > [Blog >] page), renders a visible .crumbs nav in the hero, and emits BreadcrumbList JSON-LD. Added breadcrumbJsonLd() to SeoHead + small .crumbs CSS.
- (4) Sitewide schema: SeoHead now builds a single JSON-LD @graph with base Organization + WebSite nodes on EVERY page, merged with page nodes. jsonLd prop accepts an object or array; node-level @context stripped. Article/BlogPosting now reference #organization via @id. Client soft-nav syncHead updates the whole graph.
- Verified: build @graph per page — index: Organization/WebSite/SoftwareApplication; guide: +Article+BreadcrumbList; post: +BlogPosting+BreadcrumbList; privacy/blog-index: Organization/WebSite. robots/llms static files correct. Preview: breadcrumb renders (Home/Blog/page), no console warnings, soft-nav graph updates.

## 2026-06-24 — Add <lastmod> to sitemap.xml
- Files changed: frontend/public/sitemap.xml
- Added a W3C-date <lastmod> to all 12 URLs (guides 2026-06-23, home/blog/posts/mcp 2026-06-24, legal 2026-06-04) so Google/Bing get a freshness signal to re-read and re-prioritize the newer URLs. Static file, copied verbatim to dist by vite.

## 2026-06-24 — Fix stale <head> on client-side soft navigation
- Files changed: frontend/src/components/SeoHead.jsx
- vite-react-ssg's <Head> (react-helmet-async) didn't reconcile the prerendered head on <Link> navigation, so title/canonical/JSON-LD went stale. Added a browser-only useEffect in SeoHead that imperatively upserts title, canonical, description, OG/Twitter, and the JSON-LD script on every route change. No-op during the Node prerender pass (useEffect doesn't run server-side), so static heads are unchanged.
- Verified: build prerender heads intact (1 canonical + correct title per page); preview soft-nav /blog -> post now updates document.title, canonical, and JSON-LD (@type BlogPosting) correctly.

## 2026-06-24 — AEO follow-up: /blog + 3 posts + homepage FAQ expansion
- Files changed: frontend/src/content/blogPosts.js (new), frontend/src/pages/blog/BlogIndex.jsx (new), frontend/src/pages/blog/HowManyPhotos.jsx (new), frontend/src/pages/blog/NotGettingViews.jsx (new), frontend/src/pages/blog/AddMusic.jsx (new), frontend/src/components/FAQ.jsx, frontend/src/components/SeoHead.jsx, frontend/src/components/ContentLayout.jsx, frontend/src/components/Footer.jsx, frontend/src/App.jsx, frontend/vite.config.js, frontend/public/sitemap.xml
- Added a /blog index + 3 answer-first posts (how-many-photos, not-getting-views, add-music) as prerendered routes reusing ContentLayout. Posts use BlogPosting JSON-LD (added `type` to articleJsonLd + `articleType` to ContentLayout); index uses ogType=website, no JSON-LD. POSTS metadata centralized in src/content/blogPosts.js (drives index cards + each post head).
- Expanded homepage FAQ from 5 to 10 (added the handoff's real questions: time-to-make, auto-posting, draft vs public, batch scheduling, music). Plain Q&A text — no FAQPage schema.
- Footer Guides column gained a Blog link; sitemap.xml expanded to 12 URLs.
- Verified: build prerenders dist/blog.html + dist/blog/*.html (nested paths OK); head audit shows 1 self-canonical + page-specific title + BlogPosting JSON-LD per post (226–369 words). vite preview: blog index lists 3 posts, links resolve, homepage FAQ shows 10 items, footer Blog link present.
- Known limitation (pre-existing, NOT new): vite-react-ssg <Head> does not update title/canonical on client-side soft navigation between content pages — already affects the 4 shipped guide pages. SEO unaffected (crawlers + direct loads get correct prerendered heads). Flagged as a separate task.

## 2026-06-23 — AEO content pages + per-page SEO head migration
- Files changed: frontend/src/components/SeoHead.jsx (new), frontend/src/components/ContentLayout.jsx (new), frontend/src/pages/HowToMakeTikTokSlideshow.jsx (new), frontend/src/pages/TikTokSlideshowIdeas.jsx (new), frontend/src/pages/HowToScheduleTikTokPosts.jsx (new), frontend/src/pages/SlideshowVsVideo.jsx (new), frontend/src/App.jsx, frontend/vite.config.js, frontend/index.html, frontend/src/pages/{Home,Privacy,Terms,McpSetup}.jsx, frontend/src/components/Footer.jsx, frontend/public/sitemap.xml
- Built the 4 answer-first content pages from AI-OVERVIEW-HANDOFF.md (how-to-make / ideas / how-to-schedule / slideshow-vs-video). Each is a new eager route, added to vite.config PRERENDER whitelist, prerenders to static HTML (387–668 words, h1, TOC, internal links). Reused legal* CSS — no new styles. Article JSON-LD via shared SeoHead (no FAQPage/HowTo schema by design).
- Migrated SEO head off hardcoded index.html into per-page vite-react-ssg <Head> (SeoHead component). index.html now holds only invariant tags + a fallback <title> for the app shell. Home/Privacy/Terms/Mcp each got their own SeoHead so they don't regress (Home keeps the SoftwareApplication JSON-LD + og:type=website). Fixes the duplicate/conflicting canonical that the naive approach produced.
- Footer "Company" dead-link column replaced with a "Guides" column linking the 4 pages; sitemap.xml expanded to all 8 public URLs.
- Verified: `npm run build` prerenders all 8 pages; head audit shows exactly 1 self-canonical, page-specific title first, 1 OG set, correct JSON-LD per page. vite preview: clean hydration (no console warnings), 550 visible words, no horizontal overflow, correct runtime document.title + single canonical.

## 2026-06-17 — Enable promotion codes on Stripe checkout
- Files changed: backend/src/routes/billing.js
- Added `allow_promotion_codes: true` to the checkout session so a promo-code field appears on the hosted Checkout page. Enables launch discounts and lets a 100%-off coupon run a real $0 subscription end-to-end (validates the live webhook → DB plan flip without spending money).

## 2026-06-16 — Gate TikTok connect behind Pro plan
- Files changed: backend/src/lib/limits.js, backend/src/routes/tiktok.js, frontend/src/components/dashboard/TikTokConnectCard.jsx, frontend/src/pages/dashboard/SettingsPage.jsx
- TikTok connect is now Pro-only. Defense in depth, two layers:
  - Backend: added `isPaidUser(userId)` to limits.js (active/trialing sub on a known PLANS key). `/api/tiktok/connect` redirects non-Pro users to `/dashboard/settings?tiktok=upgrade` before starting OAuth — can't be bypassed by hitting the URL directly.
  - Frontend: TikTokConnectCard takes `isPro` + `onUpgrade`. Free users see "Upgrade to Pro" (opens UpgradeModal) instead of "Connect TikTok", with copy explaining it's a Pro feature. SettingsPage computes `isPro` from billing status and auto-opens the upgrade modal when it sees `?tiktok=upgrade`.

## 2026-06-16 — Single "Pro" paid plan (collapse 3 tiers → 1)
- Files changed: backend/src/lib/plans.js, api/mcp.js, frontend/src/components/Pricing.jsx, frontend/src/components/dashboard/UpgradeModal.jsx, .env.local
- Replaced Starter/Growth/Scale with ONE paid plan **Pro** ($9.99/mo, unlimited usage). World is now Free + Pro. Free tier limits (limits.js FREE_LIMITS) untouched.
- plans.js: `PLANS = { pro: { priceId: STRIPE_PRICE_PRO, limits: UNLIMITED } }`. `planForPriceId` / `getLimitsForUser` / `billing.js` checkout need no change — they iterate PLANS, so any non-active-pro sub falls back to Free automatically.
- api/mcp.js: `PAID_PLANS = new Set(['pro'])`.
- Stripe: created live test price `price_1Tj6PyRWAbS72VbpWbPRqO4Y` (product "Slidr Pro", $9.99/mo) via Stripe MCP. Set `STRIPE_PRICE_PRO` in .env.local (replaced STARTER/GROWTH/SCALE). **TODO: set STRIPE_PRICE_PRO in Railway dashboard before prod deploy; remove old price env vars there.**
- Pricing.jsx now shows Free + Pro cards; UpgradeModal shows single Pro option (`startCheckout('pro')`).
- No DB migration: no live subscribers (only sandbox test sub).

## 2026-06-16 — Free-user quotas + paid-only MCP
- Files changed: backend/src/lib/limits.js, backend/src/lib/plans.js, backend/src/routes/slideshows.js, api/mcp.js, frontend/src/lib/limits.js, frontend/src/components/Pricing.jsx
- Free tier tightened: albums 5→2 (lifetime). Slideshow renders, previously UNCAPPED (GAP A), now gated at rendersPerMonth (free=4) — monthly metering via count of public.slideshows rows in the current calendar month (no new table needed; one create_slideshow = one row = one render). Added `monthlyRenderCount(userId)` to limits.js; gate added before render work in slideshows.js POST. Replaced unused lifetime `slideshows` limit key with `rendersPerMonth` across FREE_LIMITS + PLANS (starter=30/mo, growth/scale=unlimited). billing.js serializes new key to frontend automatically.
- MCP made paid-only (closes GAP B/C without metering the scraper): api/mcp.js handler now checks `hasActivePaidPlan(userId)` (active/trialing sub on starter|growth|scale) right after token auth and returns 402 for free users — so no MCP tool needs its own quota check, and free users can't reach the Pinterest scraper at all. Decision: any paid plan unlocks MCP (incl. Starter); added "MCP support" to Starter pricing copy to match.
- Open item (deferred, user choice): api/v1 REST API + api/api-keys still have NO plan check — anyone with a key can hit them, despite "API access" being marketed as Scale-only. Left untouched this pass.

## 2026-06-16 — Preload album pictures on Collections page (light)
- Files changed: frontend/src/pages/dashboard/AlbumDetailPage.jsx, frontend/src/pages/dashboard/CollectionsPage.jsx
- Added a shared `albumDetailCache` Map + `prefetchAlbumDetail()` in AlbumDetailPage. CollectionsPage now warms every album's detail (image-list JSON + first image preloaded via `new Image()`) with bounded concurrency (3 workers) once the album list loads. AlbumDetailPage seeds its state from the cache for instant paint, then revalidates in the background (stale-while-revalidate). Cache kept consistent on rename/upload/image-delete/album-delete. "Light" scope: only the first ~2 rows (WARM_COUNT=10) of each album are byte-preloaded so the above-the-fold view opens instantly; remaining thumbs lazy-load when the album is actually opened.

## 2026-06-16 — TikTok growth KPIs on dashboard
- Files changed: backend/src/routes/tiktok.js, frontend/src/pages/dashboard/DashboardPage.jsx, frontend/styles.css
- Added GET /api/tiktok/kpis endpoint: fetches last 20 videos via TikTok video list API, aggregates total views, avg views/post, total shares, and engagement rate ((likes+comments+shares)/views %)
- Dashboard fetches /api/tiktok/stats and /api/tiktok/kpis in parallel; shows a second "Performance" row with the 4 KPIs when connected and videos exist

## 2026-06-16 — TikTok media cleanup after publish
- Files changed: backend/src/lib/storage.js, backend/src/routes/tiktok.js
- Added `deleteTikTokImages` to storage.js; called fire-and-forget after `pollPublishStatus` in the publish endpoint so tiktok-media bucket files are removed after each publish (success or failure)

## 2026-06-16 — Developer page: add MCP tools section
- Files changed: frontend/src/pages/dashboard/DeveloperPage.jsx, frontend/styles.css
- Added MCP Tools section listing all 11 tool definitions from /api/mcp with name, params, and description. Added purple badge style for MCP method labels (.endpoint__method--mcp) and .dash-card__sub for the section subtitle.

## 2026-06-15 — Create Slideshow: allow skipping the script
- Files changed: backend/src/routes/slideshows.js, frontend/src/pages/dashboard/CreateSlideshowPage.jsx
- POST /slideshows now treats scriptId as optional: when omitted, each selected picture becomes a caption-free slide (pages = pictureIds.map(content:'')). Name defaults to "Untitled slideshow". Wizard step 0 has a "Skip — no script" button; without a script the user picks 1–10 pictures (maxPictures), Next/Continue gate on canProceed (>=1 picture) instead of exact page-count match, review shows "No script · N pictures, no captions". Renderer already no-ops on empty text, so no renderer change.

## 2026-06-15 — Admin script templates: title+subtitle + in-place edit + modal add/edit
- Files changed: backend/src/routes/admin.js, frontend/src/pages/admin/AdminPage.jsx, frontend/src/pages/dashboard/ScriptCollectionDetailPage.jsx
- Admin Script Templates panel now adds pages with a Title input + optional Subtitle textarea (same blank-line content convention the renderer splits on), and pages can be edited via a new PATCH /admin/script-templates/:id/pages/:pageId endpoint. Add/edit forms open as centered modal overlays (both admin and the user script page) instead of inline. Display splits content into a big title + smaller subtitle, with Edit/Delete actions per page. Zero migration — reuses the scripts.content column.

## 2026-06-15 — Script page title + subtitle
- Files changed: mcp_server/server.py, frontend/src/pages/dashboard/ScriptCollectionDetailPage.jsx
- Pages can now carry an optional subtitle. Stored zero-migration in the existing `content` string: title, a blank line, then subtitle. Renderer (server.py /render) splits on the first blank line, draws the title at the current size and the subtitle at 0.62x with a gap; the fit-to-frame shrink loop now measures the combined title+gap+subtitle block so the whole unit never clips. Title-only pages are unchanged (legacy single-tier). Editor now has a Title input + optional Subtitle textarea that combine on save and split back on display.

## 2026-06-15 — Dashboard + tabs redesign (DESIGN.md)
- Files changed: frontend/styles.css, frontend/src/components/dashboard/Sidebar.jsx, frontend/src/pages/dashboard/DashboardPage.jsx, CollectionsPage.jsx, SlideshowsPage.jsx, ScriptsPage.jsx, SettingsPage.jsx, DeveloperPage.jsx, frontend/src/pages/admin/AdminPage.jsx
- Branch: design/dashboard-redesign. Full visual rethink of the authenticated app while preserving ALL functionality (every fetch, handler, route, modal, NavLink, signOut, billing/tiktok/api flows untouched).
- Approach: appended an override-only "DASHBOARD REDESIGN LAYER" to styles.css that elevates the shared surfaces (sidebar, cards, empty states, modals, page headers) — so all 11 pages + admin + detail pages + modals upgrade at once with zero logic risk.
- Sidebar: grouped nav (Overview/Library/Account) with mono group labels, active-state accent left-bar + tint, account card with avatar initial. Same NAV items/handlers.
- Dashboard home: rebuilt minimal stats page into an overview — welcome header, quick-action bento (Create slideshow/New collection/Write script/Connect TikTok → existing routes), and TikTok stat cards / connect prompt (preserves /api/tiktok/stats fetch).
- Cards (.dash-card/.album-card): softer --r-lg radius, hover lift + accent glow. Empty states + modals rounded. Consistent eyebrow + divider on every page header (Collections/Slideshows/Scripts/Settings/Developer/Admin).
- Fixes: added :root aliases --text-muted/--text-dim (several inline styles referenced undefined --text-muted) and a generic .input class (admin template inputs were unstyled).
- Verified: CSS parses (landing intact), new rules live, --text-muted resolves, dashboard compiles with no console errors. Authed visual check pending user (sandbox has no session; screenshot tool hangs here).

## 2026-06-15 — Applied DESIGN.md to production landing (React)
- Files changed: frontend/src/pages/Home.jsx, frontend/src/components/Hero.jsx, frontend/src/components/Features.jsx, frontend/src/components/HowItWorks.jsx, frontend/src/components/Pricing.jsx, frontend/src/components/FAQ.jsx, frontend/src/components/CTAStrip.jsx, frontend/src/components/Marquee.jsx (new), frontend/src/components/ProblemStat.jsx (new), frontend/styles.css, .claude/launch.json
- Converted the production landing to the approved DESIGN.md/mockup look while preserving ALL functionality (every Link/route, FAQ <details> accordion, pricing CTAs → /onboarding, banner → /mcp). No changes to :root tokens or any shared/dashboard/auth/legal CSS — all new rules are landing-scoped.
- Hero: auto-advancing + click/keyboard-swipe phones (was static), mouse spotlight, mask-reveal headline, orange keyword chip, hero meta stats row, refreshed hero copy to match mockup.
- New sections: marquee band (Upload·Prompt·Render·Post·Repeat·Go viral) + social-proof row + "9 out of 10" problem-stat (instant.one signature). Features grid → asymmetric 6-col bento with spotlight-follow hover (kept all 6 features). Scroll reveals on all section heads/cards via IntersectionObserver in Home.jsx. Full prefers-reduced-motion fallback.
- launch.json: pinned slidr dev server to --port 5173 --strictPort for reliable preview.
- Verified on dev server (port 5173): all sections render, links/accordion/click-advance intact, 6-col bento widths [752,368,368,752,560,560], no horizontal overflow, no console errors.

## 2026-06-15 — Landing page design spec + animated mockup
- Files changed: DESIGN.md (new), design/landing-mockup.html (new), .claude/launch.json
- Authored DESIGN.md (9-section web-design spec): dark near-black canvas + hot-orange accent, Space Grotesk/Inter type, L3 interaction tier, full component/responsive/motion rules.
- Built self-contained animated landing mockup adapting instant.one's structure (oversized statement headlines, single accent CTA, problem-stat line, logo band, alternating feature rows) skinned in our dark/orange style. Hero centerpiece = 5-phone TikTok slideshow constellation (auto-advancing captions matching the reference image, click/keyboard swipe, mouse spotlight, mask-reveal headline, manifesto marquee, SpotlightCard bento, scroll reveals, prefers-reduced-motion fallback).
- Added "design-mockup" static-serve config to launch.json for previewing. Verified via DOM/computed styles: 5 phones, orange CTA/chips rgb(255,106,26), near-black bg, 7 sections, no console errors. Not wired into React (mockup only, per request).

## 2026-06-15 — Create Slideshow selection wizard (phase 1: selection only)
- Files changed: frontend/src/pages/dashboard/CreateSlideshowPage.jsx (new), frontend/src/App.jsx, frontend/src/pages/dashboard/SlideshowsPage.jsx
- Added a multi-step wizard at /dashboard/slideshows/create (registered before :slideshowId). "+ Create slideshow" button added to the Slideshows header.
- Step 1: list script collections (reuses GET /api/scripts), each card has a Preview that lists all page captions (GET /api/scripts/:id) in a modal. Selecting a script loads its pages and sets required picture count = page_count.
- Step 2: browse albums (GET /api/albums) and drill into any album (GET /api/albums/:id); ordered cross-album picture selection with numbered badges, a selected strip with ‹ › reorder, and a hard cap at page_count. Next enabled only when selected count === page_count.
- Step 3: review — picture↔page pairings shown read-only; "Continue" enabled at exact count but is a stub (no slideshow built yet — TODO marks the next phase).
- No backend changes; all endpoints already existed. Frontend prod build passes.

## 2026-06-14 — React Doctor batch 2+3 (async-await-in-loop + unused-export) + favicon
- Files changed: api/mcp.js, backend/src/lib/auth.js, backend/src/lib/limits.js, backend/src/lib/storage.js, frontend/src/lib/auth-client.js, frontend/src/lib/limits.js, frontend/public/slidr logo.png (added)
- Branch: perf/react-doctor-batch2. Resolved 7 findings (1 async + 6 unused-export); total issues 35→27. No new findings (verified via diagnostics diff).
- async-await-in-loop: fixed ONLY api/mcp.js get_album_pictures — the per-image signView() calls are independent, so parallelized with Promise.all (order preserved by index, output byte-identical). LEFT the other 3 as intentional-sequential (documented): tiktok.js pollPublishStatus (status polling w/ delays + early return), and the AdminPage/AlbumDetailPage upload loops (backend assigns image position via `select max(position)+1` per upload → parallel uploads would race to duplicate positions; AlbumDetailPage also early-breaks on LIMIT_REACHED). These will remain flagged by react-doctor by design.
- unused-export ×6: dropped the `export` keyword on backend `auth`, backend `FREE_LIMITS`, backend `BUCKET`, frontend `FREE_LIMITS` (each used only in-file, zero external importers — grep-verified). For frontend auth-client.js removed `signIn, signUp` from the destructured export (callers use `authClient.signIn/.signUp` via the separate `authClient` export); kept `signOut` + `useSession` (imported by Sidebar/SettingsPage/Home/ProtectedRoute/Login).
- favicon: committed frontend/public/slidr logo.png (631 KB) — index.html referenced /slidr logo.png but the asset was never committed (would 404 in prod). Separate commit 83600da.
- Process note: a background automation auto-committed the prior batch-1 work + unrelated changes (favicon link, package.json doctor script, template per-image-delete) and PUSHED to origin/main during the session (commits d2c0af1, 3991560, f4fc293), bypassing the branch→test→approve workflow. Surfaced to user; user chose to accept + fix favicon + continue. Batch-1 fixes are verified-correct on main.
- NOT YET DONE (awaiting approval — highest risk, auto-deploys to prod): unused-file ×19. vercel.json analysis: api/albums.js, api/albums/[id].js, api/albums/[id]/images.js, api/images/[id].js, api/scripts.js are dead Vercel funcs shadowed by Railway rewrites (safe-ish to delete, frees Hobby 12-fn slots). The rest (api/mcp.js, api/auth/[...all].js, api/oauth-*, api/api-keys*, api/v1/*, api/dev-login.js, api/_lib/*) are LIVE framework entrypoints/libs = false positives, KEEP. Deleting the 5 dead funcs also clears 2 of the 3 remaining js-flatmap-filter.

## 2026-06-14 — React Doctor safe-perf batch (behavior-preserving rewrites)
- Files changed: backend/src/routes/slideshows.js, backend/src/routes/albums.js, backend/src/routes/admin.js, backend/src/index.js, backend/src/lib/auth.js, api/mcp.js, frontend/src/pages/dashboard/SlideshowsPage.jsx, frontend/src/pages/dashboard/CollectionsPage.jsx
- Branch: perf/react-doctor-safe-rewrites. Follow-up to the top-3 pass (6bbede1). Resolved 15 low-risk React Doctor findings; score 47→49, total issues 49→35.
- js-flatmap-filter ×11: replaced `.map(x => x.field).filter(Boolean)` with `.flatMap(x => x.field ? [x.field] : [])` (single pass). Sites: slideshows.js (3), albums.js (1 of 2), admin.js (3), index.js + lib/auth.js CORS/trustedOrigins arrays, api/mcp.js saveScript. Behavior identical (path/URL strings; '' dropped by both forms).
- js-combine-iterations ×1 (api/mcp.js:402): `results.filter(fulfilled).map(value)` → single `flatMap`.
- js-min-max-loop ×1 (api/mcp.js:407): `done.sort((a,b)=>a.position-b.position)[0]` → non-mutating `done.reduce((best,x)=> !best||x.position<best.position ? x : best, null)`. Confirmed `done` is not reused after this line, so dropping the in-place sort is safe; strict `<` preserves the stable-sort tie behavior (earliest wins).
- prefer-module-scope-pure-function ×1: hoisted `preloadImages` out of SlideshowsPage to module scope (no closure deps; uses only its `slides` arg + `new Image()`).
- no-tiny-text ×1: TEMPLATE badge fontSize 10px→12px in CollectionsPage (minor visual bump — flagged for user review).
- Deferred (not in this branch): 3 js-flatmap-filter in api/_lib/auth.js, api/albums.js, api/albums/[id].js — the latter two are dead Vercel funcs shadowed by Railway rewrites (vercel.json), so they go to the unused-file deletion-triage batch instead of being rewritten here.
- Verified: node --check passed on all 6 edited backend/api files; react-doctor before/after diff confirms the 15 target findings gone and no new findings (the transient unused-file on a scratch helper was removed from the repo).

## 2026-06-14 — Template album per-image delete + admin env gate
- Files changed: backend/src/routes/admin.js, frontend/src/pages/admin/AdminPage.jsx, backend/src/lib/adminAuth.js, frontend/vite.config.js, .env.local
- Added `DELETE /api/admin/templates/:id/images/:imageId` to remove a single template image (storage + DB), verifying parent is a template
- Admin page: hover trash-can button on each template picture (reuses `.picture__overlay`/`.picture__btn--danger`), decrements image_count on delete
- adminAuth now reads `ADMIN_EMAILS` env (comma-separated) instead of a hardcoded email, so dev@slidr.local can be admin locally
- vite.config.js: added `/api/admin` to DATA_ROUTES so it proxies to the local Express backend (:8080) instead of Vercel dev

## 2026-06-14 — Template Albums feature
- Files changed: backend/src/lib/adminAuth.js (new), backend/src/routes/admin.js (new), backend/src/index.js, backend/src/routes/albums.js, vercel.json, frontend/src/pages/admin/AdminPage.jsx (new), frontend/src/App.jsx, frontend/src/pages/dashboard/CollectionsPage.jsx, frontend/src/pages/dashboard/AlbumDetailPage.jsx
- DB migration: added `is_template` column to albums, allowed NULL user_id on albums + images
- Template albums: global, admin-curated, read-only, not counted against free tier limit, sorted after user albums in Collections with a TEMPLATE badge
- Admin UI at /admin (gated to thesuper2021@gmail.com): create template albums, bulk-upload images from local machine
- Album detail page shows read-only banner + hides upload/rename/delete controls for templates

## 2026-06-13 — TikTok media URL gets .jpg extension (sandbox photo_pull_failed)
- Files changed: backend/src/routes/tiktok.js, backend/src/routes/tiktok-media.js
- Context: confirmed sandbox "Slidr Test" key (sbawtqeymbj20fspa8) matches Railway envs, both domains verified under it, tester added, scopes ok. init returns ok but TikTok never fetches the media URL (no GET in http logs) and fails photo_pull_failed in ~1.6s on BOTH railway + slidr.cloud URLs.
- Last code lever: TikTok docs example photo URLs all end in a real image extension; ours was extension-less w/ query string. Added .jpg to the photo_images URL; media route strips /\.jpe?g$/ before HMAC verify + DB lookup (sig still on bare id).
- Diagnostic: if this works, extension was the cause. If it fails identically, it's a sandbox limitation (sandbox doesn't execute photo PULL_FROM_URL) and the real fix is submitting for Content Posting API audit.

## 2026-06-13 — Renderer outputs JPEG instead of PNG
- Files changed: mcp_server/server.py, api/mcp.js
- Why: TikTok photo posts only accept JPEG/WebP; slides were rendered as PNG. Render JPEG at source so the tiktok-media transcode becomes a no-op for new slides and slides are smaller.
- server.py /render: img.save(format="JPEG", quality=90), media_type image/jpeg. img is already .convert("RGB") so no alpha issue. Deploys to Cloud Run.
- api/mcp.js create_slideshow: upload path .png→.jpg, contentType image/png→image/jpeg. Deploys to Vercel.
- No-break verification (Explore sweep): album uploads derive ext from content-type (albums.js EXT map) — unaffected. slideshows.js serves via signViewBatch signed URLs — format-agnostic. thumbnail_url = slide storage path — format-agnostic. Frontend previews render via signed URLs; AlbumDetailPage download derives filename ext from blob.type. No hardcoded .png consumers. Existing PNG slides still render fine and TikTok transcode (tiktok-media.js) still covers them.

## 2026-06-13 — Fix TikTok photo_pull_failed: transcode PNG → JPEG
- Files changed: backend/src/routes/tiktok-media.js, backend/package.json (+sharp)
- Root cause (found via new Railway logs): status poll returned FAILED / "photo pull failed". Renderer saves slides as PNG (mcp_server/server.py:120), but TikTok's photo-post API only accepts JPEG/WebP — PNG → photo_pull_failed.
- Fix: tiktok-media endpoint now transcodes any non-JPEG to JPEG via sharp (flatten on black bg, quality 90) before streaming. Always serves Content-Type image/jpeg with correct Content-Length. Works for all existing PNG slides without re-rendering.
- Deploy note: sharp pulls native binaries per-platform; Railway's npm install fetches the Linux build automatically.

## 2026-06-13 — TikTok publish logging to Railway console
- Files changed: backend/src/routes/tiktok.js, backend/src/routes/tiktok-media.js
- Problem: "Something went wrong" with no visibility into why. Routes made TikTok API calls but logged nothing.
- tiktok.js: logInfo/logError around init request+response (logs tiktokCode/message/log_id/publishId), per-attempt status poll, failure, and success. All single-line JSON via lib/logger.js → Railway indexes them.
- tiktok-media.js: logs each pull request (with user-agent so we can confirm TikTok's fetcher reached us), and every failure branch (bad token/sig, not found, sign failed, upstream failed) plus a served line with byte count.
- Central error middleware (index.js) already logs request_failed with stack — unhandled 500s were already covered.
- To debug: open Railway → service logs, filter for "tiktok.". Search by log_id at TikTok's side if needed.

## 2026-06-13 — Fix TikTok publish: drafts never appeared
- Files changed: backend/src/routes/tiktok-media.js, backend/src/routes/tiktok.js
- Root cause: PULL_FROM_URL pull failed silently. (1) tiktok-media 302-redirected TikTok's fetcher to an unverified *.supabase.co host; (2) /publish reported success the moment init returned a publish_id, before the async image pull ran, so failures were invisible.
- tiktok-media.js: now fetches the signed Supabase bytes server-side and streams them back on the verified railway domain (no 302).
- tiktok.js: added pollPublishStatus() against /v2/post/publish/status/fetch/; /publish now waits for SEND_TO_USER_INBOX (or surfaces FAILED fail_reason) instead of falsely reporting success.
- NOTE: requires slidr-production.up.railway.app verified as a URL prefix property in the TikTok Developer portal.

## 2026-06-13 — Rate limiting for albums, scripts, and API keys
- Files changed: api/albums.js, api/scripts.js, api/api-keys.js, frontend/src/components/dashboard/CreateAlbumModal.jsx, frontend/src/components/dashboard/CreateScriptCollectionModal.jsx, frontend/src/pages/dashboard/CollectionsPage.jsx, frontend/src/pages/dashboard/ScriptsPage.jsx, frontend/src/components/dashboard/ApiKeysCard.jsx
- Albums: 3 per minute limit (DB count check, 429 + RATE_LIMIT code); Scripts: 2 per minute; API keys: hard cap of 4 total (409 + KEY_LIMIT)
- Frontend modals propagate RATE_LIMIT via new onRateLimit prop; pages show "Slow down a bit" modal with the server message
- API keys Create key button greyed out (opacity 0.4, pointerEvents none) with tooltip when at 4 keys

## 2026-06-12 — Dashboard stats page (TikTok analytics)
- Files changed: backend/src/routes/tiktok.js, frontend/src/pages/dashboard/DashboardPage.jsx (new), frontend/src/App.jsx, frontend/src/components/dashboard/Sidebar.jsx
- Added `GET /api/tiktok/stats` backend endpoint with automatic access token refresh. Fetches follower_count, following_count, video_count, likes_count from TikTok v2 API using the already-granted user.info.stats scope.
- Created DashboardPage at /dashboard (replaces old redirect to /dashboard/collections). Shows TikTok stat cards; shows connect prompt if not linked. Module-level cache prevents re-fetch on revisit.
- Added "Dashboard" as first sidebar nav item (end-matched so it doesn't stay active on sub-routes). Structured for future social platform sections.

## 2026-06-12 — Slideshow preloading to eliminate preview load delay
- Files changed: frontend/src/pages/dashboard/SlideshowsPage.jsx
- Added module-level `slideshowDetailsCache`. On tab mount, background-fetches every slideshow's slides immediately after the list loads and preloads all images via `new Image()`. When user opens a preview, the cache is checked first — if warm, the overlay opens instantly with no loading spinner. Falls back to a fresh fetch if the user clicks before prefetch finishes.

## 2026-06-12 — TikTok preview overlay on Slideshows page
- Files changed: frontend/src/pages/dashboard/SlideshowsPage.jsx, frontend/styles.css
- Replaced <Link> card navigation with an onClick that fetches the slideshow's slides and opens a fullscreen 9:16 TikTok-style preview overlay. Left/right arrows navigate slides, Escape and backdrop click close it. Caption renders at the bottom with a gradient scrim. Keyboard bindings (ArrowLeft/Right/Escape) added via useEffect. CSS added for .tiktok-overlay, .tiktok-frame, .tiktok-arrow, .tiktok-close, .tiktok-frame__caption, .tiktok-frame__counter.

## 2026-06-12 — Error logging/catching + agent-facing errors + tool docs
- Files changed: api/mcp.js, backend/src/lib/logger.js (new), backend/src/index.js, app_log/progress.md
- MCP: added fail() for expected failures, logToolError() (single-line JSON to stderr — the only durable sink on Vercel), and makeRegister() which wraps every tool handler in try/catch. Thrown errors are now caught, logged, and returned to the agent as a structured `{ isError: true }` text result prefixed with "❌" instead of crashing the request. Converted bare `throw new Error()` and config-failure `return text()` paths to fail(). Enriched tool descriptions + INSTRUCTIONS with "Returns:" docs and the error-format convention.
- Backend: new lib/logger.js (logInfo/logError emit structured JSON; describeError maps Postgres codes → HTTP status + stable error code). Central error middleware now logs method/path/userId/code/stack and returns `{ error, code }` (kept `error` string for frontend compat).
- Follow-up: converted search_images transient failures (HTTP non-2xx, timeout, network) from plain text() returns to fail() so they're logged + flagged isError; empty-result stays informational text(). Re-raise expected errors past the local catch. Fixed a latent shadowing bug: local `const fail` (failure counts in add_album_images/create_slideshow) collided with the new fail() helper and put it in the TDZ — renamed the counters to `failed`.

## 2026-06-12 — TikTok OAuth connection flow
- Files changed: backend/src/routes/tiktok.js (new), backend/src/index.js, vercel.json, frontend/src/pages/dashboard/SettingsPage.jsx, frontend/src/components/dashboard/TikTokConnectCard.jsx
- Added full TikTok OAuth 2.0 flow: /connect redirects to TikTok auth, /callback exchanges code + saves tokens, /status returns connection info, /disconnect removes it. DB tables tiktok_connections and tiktok_oauth_states created in Supabase. Frontend fetches status on mount and enables the Disconnect button.

## 2026-06-12 — ROOT CAUSE: DejaVu font missing on Cloud Run image
- Files changed: mcp_server/Dockerfile, mcp_server/server.py
- Symptom: caption font size changes (scrim→outline, 36px, w//18) had no visible effect — text always microscopic. Measured rendered glyph height = 6px regardless of font_size.
- Cause: python:3.12-slim has no DejaVu fonts, so ImageFont.truetype("DejaVuSans-Bold.ttf") threw and the code fell back to ImageFont.load_default() — a fixed ~11px bitmap that IGNORES font_size. Every render since the outlined-text change used it.
- Fix: (1) Dockerfile apt-get installs fonts-dejavu-core; (2) server.py tries the absolute path /usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf then the bare name before load_default. Now w//18 actually applies. Branch fix/dejavu-font → Cloud Run rebuild.

## 2026-06-12 — Caption font back to proportional scaling
- Files changed: mcp_server/server.py
- Fixed 36px was unreadable on real Pinterest images (1024px+ wide → 36px = 3.5% of width). E2E test confirmed the whole MCP flow works but the caption was a tiny line.
- font_size = max(28, w // 18): ~57px on a 1024px image, stays proportional across sizes, 28px floor for tiny images. Branch feat/caption-scale-w18 → Cloud Run.

## 2026-06-12 — Delete slideshow from the Slideshows grid
- Files changed: backend/src/routes/slideshows.js, frontend/src/pages/dashboard/SlideshowsPage.jsx, frontend/styles.css
- Added DELETE /api/slideshows/:id (ownership-checked): removes slide PNGs from storage (bucket().remove), deletes slides rows then the slideshow row. Mirrors the albums delete route.
- SlideshowsPage: each card wrapped in .album-card-wrap with a hover-reveal trash button (.album-card__delete, top-right). Click opens a confirm modal; on confirm calls api.del and drops the card from state. Build passes.
- Deploys: backend route → Railway; UI → Vercel. Branch feat/delete-slideshow.

## 2026-06-12 — Slideshow caption style: outlined white text, no scrim bar
- Files changed: mcp_server/server.py (/render endpoint)
- User wants TikTok-style captions (bold white text with thick black outline drawn straight on the photo), not a black scrim bar over the bottom 40% with centered text.
- Removed the RGBA scrim composite. Text now drawn with PIL stroke_width/stroke_fill (white fill, black stroke = max(2, font_size//12)), font bumped to w//18, word-wrap accounts for stroke width, whole block vertically centered over the full image.
- Verified locally with a real Pinterest test image (Pillow 12.2) — preview matched the reference screenshot. NOTE: this is the Cloud Run render service; takes effect only after redeploying Cloud Run (separate from Railway/Vercel). Branch feat/slideshow-outlined-text.

## 2026-06-12 — Slideshows land in Slideshows section (not Collections)
- Files changed: api/mcp.js (create_slideshow), backend/src/routes/slideshows.js (new), backend/src/index.js, vercel.json, frontend/src/pages/dashboard/SlideshowsPage.jsx, frontend/src/pages/dashboard/SlideshowDetailPage.jsx
- Problem: create_slideshow wrote its output into albums/images, so rendered slideshows showed up in Collections next to source albums; the Slideshows section was a hardcoded empty state. The schema already had purpose-built slideshows + slides tables (0 rows) plus /dashboard/slideshows routes, unused.
- create_slideshow now inserts a public.slideshows row (status 'ready') and one public.slides row per caption (image_url = storage_path, signed on read — no expiry), and sets thumbnail_url to the first rendered slide. Source pictures stay in albums/images → Collections; rendered output → Slideshows. Parallel render retained.
- New backend slideshowsRouter: GET /api/slideshows (list + signed thumbnail + slide_count), GET /api/slideshows/:id (slideshow + signed slides). Mounted in index.js; vercel.json rewrites /api/slideshows[/:path*] → Railway (convention).
- SlideshowsPage now fetches /slideshows and renders an album-grid; SlideshowDetailPage fetches /slideshows/:id and renders the slides with captions. Frontend build passes.

## 2026-06-12 — Parallelize create_slideshow render (fix client timeout)
- Files changed: api/mcp.js (create_slideshow tool)
- Live MCP test of all 7 tools passed except create_slideshow, which rendered slides sequentially (sign → POST /render up to 20s → upload, per slide). 4 captions exceeded the MCP client request timeout; the client returned an error while the server kept rendering, and res.on('close') tore down the handler mid-render — leaving a partial album (3/4 slides) and no album id in the response.
- Fix: replaced the sequential for-loop with Promise.allSettled over captions (mirrors add_album_images), position = caption index so concurrent inserts don't race on order. Wall-time now ~max(single render) instead of sum, keeping 4+ slide jobs under the timeout. ok/fail summary unchanged.
- Branch fix/slideshow-parallel-render. Test albums from the live run still in account (MCP Live Test Slideshow, MCP Live Test — cozy fall coffee) — to be cleaned up.

## 2026-06-08 — Implement add_album_images (search → Supabase → album)
- Files changed: api/mcp.js (un-stub add_album_images; remove MIGRATING const; INSTRUCTIONS full workflow)
- Un-stubbed the Vercel MCP `add_album_images`: validates album ownership, fetches each URL server-side (`fetch`, 15s timeout), uploads the ORIGINAL bytes to Supabase Storage `slidr-media` at `${userId}/${albumId}/${uuid}.${ext}`, inserts `public.images` rows (storage_path, source_url, position). Mirrors the existing api/albums/[id]/images.js uploader (no re-encode/sharp — decision: store originals, matches the browser uploader). Batch runs in parallel via Promise.allSettled with pre-assigned positions (base = max(position)+1, then base+i) to avoid a race; caps at 20; returns an added/failed summary. Content types: jpg/png/webp; skips others; 10MB/image guard.
- No new Vercel function (inside api/mcp.js) → Hobby 12-function cap untouched. Reuses storage.js (bucket/signView/storageReady) + pg pool; no new env.
- Verified live end-to-end on https://slidr-zeta.vercel.app/api/mcp: create_album → search_images(4) → add_album_images ("✅ Added 4") → get_album_pictures returns 4 signed slidr-media URLs. Test album "e2e test — fall outfits" (id e411bf52-…) left in the account. Branch feat/add-album-images (not merged to main yet).

## 2026-06-08 — Pinterest scraper as a FastAPI service on Cloud Run + wire search_images
- Files changed: mcp_server/server.py (rewrite fastmcp→FastAPI), mcp_server/_lib/pinterest.py (env-tunable sleep), mcp_server/requirements.txt (trim to fastapi/uvicorn/pinscrape), mcp_server/Dockerfile (CMD→uvicorn), deleted mcp_server/_lib/{db,storage}.py; api/mcp.js (real search_images + INSTRUCTIONS), vercel.json (maxDuration 60 on api/mcp.js)
- Why: the Vercel MCP's search_images was a stub. pinscrape→opencv is too heavy for Vercel, so the scraper stays on Cloud Run. Repurposed the now-idle slidr-mcp service into a tiny FastAPI app exposing GET /search?q=&limit= (returns a bare JSON array of Pinterest URLs), gated by an X-API-Key shared secret; the Vercel search_images tool fetches it.
- server.py: FastAPI app, GET / + /health (unauth, for Cloud Run probes), GET /search (X-API-Key required, fail-closed; pinscrape exceptions → empty [] 200 so the tool says "No images found"). Stripped all MCP/fastmcp/auth/db/storage.
- pinterest.py: sleep_time now from PINSCRAPE_SLEEP env (default 1, was hardcoded 2) to keep a search inside the Vercel timeout. Proxies still hardcoded (prior decision) — flagged for rotation since they're in git history.
- api/mcp.js search_images: fetch `${SCRAPER_URL}/search` with `X-API-Key: ${SCRAPER_API_KEY}`, 55s AbortController, returns the original `Found N image(s) for "…"` text. No new Vercel function (inside api/mcp.js) so the 12-function cap is untouched; vercel.json sets maxDuration 60 to survive scrape latency.
- New env: Cloud Run SCRAPER_API_KEY + PINSCRAPE_SLEEP; Vercel SCRAPER_URL + SCRAPER_API_KEY.
- Verified locally: py_compile + node --check + vercel.json parse; FastAPI TestClient (health 200, no-key 401, with-key returns list, limit=99 → 422, scrape error → [] 200). Branch: feat/cloudrun-scraper.
- Deployed scraper to Cloud Run slidr-mcp (revision …00013+) and Vercel. Two bugs found in prod and fixed:
  1) pinscrape's PinImage.url is a pydantic HttpUrl, not str → json.dumps 500. First fix (filter isinstance str) wrongly dropped all → []. Correct fix: str()-coerce in pinterest.py then keep http URLs.
  2) `vercel env add` via PowerShell pipe set SCRAPER_URL/SCRAPER_API_KEY to empty; re-added via `cmd /c echo … | vercel env add`. (`vercel env pull` shows CLI-added vars as "" because they're stored "sensitive" — values are actually set; don't trust pull for verification.)
- Verified live end-to-end: GET /search returns i.pinimg.com URLs (X-API-Key gated; no-key 401); and tools/call search_images through https://slidr-zeta.vercel.app/api/mcp returned `Found 4 image(s) for "fall outfits"` + URLs. Some queries intermittently return [] (rotating-proxy/Pinterest variability) — expected, not a bug. Cloud Run env: SCRAPER_API_KEY + PINSCRAPE_SLEEP=1; Vercel env: SCRAPER_URL + SCRAPER_API_KEY. Branch not merged to main yet.

## 2026-06-08 — Move MCP server onto Vercel (kill the cross-origin OAuth split)
- Files changed: api/mcp.js (new), api/oauth-protected-resource.js, api/oauth-authorization-server.js, package.json (+@modelcontextprotocol/sdk, +zod)
- Why: connector kept failing "Couldn't register with Slidr's sign-in service" pre-browser. Diagnosed vs the working Vyral connector — root cause is Better Auth's OIDC metadata advertising a `jwks_uri` it doesn't actually serve (docs: "JWKS… Not fully implemented"); when Claude sees OIDC/jwks it fetches keys during setup, gets 404, aborts. Also the MCP server lived on Cloud Run (different origin from the Vercel auth server) only because pinscrape→opencv didn't fit Vercel serverless. Decision: host MCP on Vercel co-located with Better Auth, clean OAuth surface.
- api/mcp.js: MCP server as a Vercel Node function using @modelcontextprotocol/sdk (StreamableHTTPServerTransport, stateless — works with Node req/res directly, no Next.js/mcp-handler coupling). Auth = validate Bearer token directly against Better Auth's oauthAccessToken table (same query the Cloud Run server used) + manual 401 with WWW-Authenticate → /.well-known/oauth-protected-resource for discovery. Tools: verify_connection, list_albums, create_album, get_album_pictures (real, via pg pool + signView); search_images + add_album_images are "being migrated" stubs (no Pinterest scraper per scope).
- oauth-protected-resource.js: now advertises resource = https://<host>/api/mcp (the real MCP endpoint, was the bare origin), authorization_servers = [origin], built host-relative.
- oauth-authorization-server.js: stop proxying Better Auth's full OIDC metadata; serve curated minimal OAuth 2.0 metadata (authorize/token/register, S256, code+refresh, token_endpoint_auth_methods incl. none) — NO jwks_uri/userinfo/id_token signing. Mirrors Vyral's working surface. Better Auth's actual endpoints are unchanged and still handle the flow.
- Connector URL becomes https://slidr-zeta.vercel.app/api/mcp. Cloud Run MCP can stay up until cutover.
- Verified locally: npm run build OK; node --check OK; SDK 1.29.0 API surface smoke-tested (McpServer + tool overloads + stateless transport + connect); live-tested that Better Auth authorize accepts non-openid/empty scope (302 to login) so dropping openid is safe. Real connector test is post-deploy on Vercel.
- Deployed to Vercel prod (vercel --prod, aliased slidr-zeta.vercel.app). Added .vercelignore to exclude the stray "api/v1 copy/" duplicate (4 extra functions) + mcp_server/graphify-out/app_log — Hobby plan caps a deployment at 12 serverless functions and we were at 16.
- Verified live end-to-end: /api/mcp unauth → 401 + WWW-Authenticate; protected-resource resource=https://slidr-zeta.vercel.app/api/mcp; AS metadata minimal (no jwks_uri); and with a real oauthAccessToken: initialize 200, tools/list returns all tools, tools/call verify_connection → "✅ Connected to slidr as thesuper2021@gmail.com". Branch: feat/vercel-mcp-server (not merged). Remaining: user adds connector https://slidr-zeta.vercel.app/api/mcp and confirms the browser OAuth/connect; then retire Cloud Run MCP + wire real search_images/add_album_images.

## 2026-06-08 — Serve public OAuth protected-resource metadata on Cloud Run MCP
- Files changed: mcp_server/server.py
- `BearerAuthMiddleware` was gating *every* path, so `GET /.well-known/oauth-protected-resource` returned 401 instead of public RFC 9728 metadata. Compliant clients (incl. Claude) follow the `WWW-Authenticate` header to the Vercel resource metadata and aren't blocked, but strict clients that probe the well-known path directly fail discovery.
- Fix: in `dispatch`, short-circuit `/.well-known/oauth-protected-resource*` with a public `PROTECTED_RESOURCE` JSON doc (mirrors the Vercel app: `resource` + `authorization_servers` → slidr-zeta.vercel.app), and pass through any other `/.well-known/*` without the bearer check (yields 404 from fastmcp instead of a misleading 401). Token auth on `/mcp` is unchanged.
- Investigation context: user hit "Couldn't register with Slidr's sign-in service (ofid_…)" adding the connector. Reproduced the full OAuth flow live against prod — discovery + DCR POST to /api/auth/mcp/register all return 200/201 reliably (4/4, ~120ms, CORS OK), so that error was transient. This change hardens discovery; it is not the cause of the registration error.
- Verified: py_compile OK; isolated Starlette TestClient run of the exact dispatch logic — well-known paths 200/pass-through, /mcp still 401 without a valid token and reaches app with one.
- Deployed to Cloud Run (revision slidr-mcp-00008-czh, 100% traffic) and verified live: /.well-known/oauth-protected-resource[/mcp] now 200 + metadata (was 401), access-control-allow-origin: * present, /mcp still 401 + WWW-Authenticate without a token. Branch: fix/mcp-wellknown-public-metadata (committed, not pushed to main).

## 2026-06-08 — Replace vendored Bing scraper with pinscrape library (Cloud Run MCP)
- Files changed: mcp_server/_lib/pinterest.py (rewrite), mcp_server/requirements.txt, mcp_server/Dockerfile; deleted mcp_server/_lib/pinterest_scraper.py
- Swapped the hand-vendored Bing-Images scraper for the `pinscrape==5.1.0` library's `Pinterest` class — `p.search(query, page_size=limit)[:limit]` returns original Pinterest image URLs via proxies. Public `search(query, limit)` signature unchanged so server.py needs no edit. Proxies kept hardcoded inline per decision.
- Dockerfile: added `apt-get install libgl1 libglib2.0-0` — pinscrape imports cv2 at module load (via __init__ → pinscrape.py and v2.py), so libGL is required at cold start even though we never call download(). requirements: requests 2.33.0→2.32.4 (pinscrape pins ~=2.32.4), dropped explicit beautifulsoup4 (transitive 4.13.4). pinscrape pulls pydotmap/opencv-python/numpy/pydantic — fine in the Cloud Run container (was the deps that broke on Vercel serverless).
- Scope: Cloud Run mcp_server only; Vercel api/_lib copy untouched.

## 2026-06-07 — slidr as OAuth provider (remote MCP step 1)
- Files changed: api/_lib/auth.js (mcp plugin), vercel.json (explicit /api/auth/:path* rewrite); supabase migration oidc_provider_tables (oauthApplication, oauthAccessToken, oauthConsent, RLS)
- Added Better Auth mcp({ loginPage: '/login' }) plugin → slidr is now the OAuth 2.1 authorization server for remote MCP connectors. Discovery at /api/auth/.well-known/oauth-authorization-server returns issuer/authorize/token/userinfo/jwks/register endpoints, PKCE S256, code+refresh grants
- Routing fix: nested /api/auth/* (oauth2/register, mcp/*, .well-known/*) were hitting Vercel 404 under bare rewrites; added explicit { source /api/auth/:path*, dest /api/auth/[...all] } rewrite (keeps dynamic /api/v1 working)
- Verified on prod: discovery 200 w/ metadata, get-session still 200 (no auth regression). Deployed via vercel --prod (auto-deploy still off)
- Next: step 2 = scaffold separate private repo slidr-mcp-server (Streamable HTTP + Better Auth MCP client) on Vercel, test connector OAuth flow

## 2026-06-07 — Album detail: rename, delete, upload, picture grid
- Files changed: api/_lib/storage.js (new), api/_lib/http.js (new), api/albums/[id].js (new GET/PATCH/DELETE), api/albums/[id]/images.js (new POST upload), api/albums.js (use shared readJson); src/pages/dashboard/AlbumDetailPage.jsx (full rebuild), src/lib/api.js (patch + upload helpers), styles.css; package.json (+@supabase/supabase-js)
- Album page: click-to-rename title (PATCH /albums/:id), Delete album w/ confirm modal (DELETE /albums/:id → removes storage objects + cascades images), drag-drop + "Upload images" + "Import a folder" (webkitdirectory), picture grid at bottom
- Upload: proxy-through-serverless (browser PUTs file → server uploads to Supabase Storage slidr-media via service role → inserts images row → returns signed view URL). Accept jpg/png/webp, 4MB cap (Vercel body limit). Private bucket; GET signs view URLs (1h)
- NEW ENV DEPENDENCY: SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY must be set in Vercel for uploads. Without them rename/delete/grid still work; upload returns 503
- Verified: npm run build (0 errors) + node --check all api files. Functional test post-deploy after env vars set

## 2026-06-07 — Create album from Collections page
- Files changed: supabase migration `albums_optional_collection`; api/_lib/db.js (new), api/_lib/auth.js (new), api/albums.js (new), api/auth/[...all].js (refactored to share auth); src/pages/dashboard/CollectionsPage.jsx, src/components/dashboard/CreateAlbumModal.jsx (new), src/pages/dashboard/AlbumDetailPage.jsx, src/App.jsx, styles.css; removed src/pages/dashboard/CollectionDetailPage.jsx
- Model revision: user's mental model is 2-level (Collections page lists albums; album holds pictures). Made albums.collection_id nullable so albums are top-level/user-owned. Routes collapsed: /dashboard/collections (list albums) + /dashboard/collections/:albumId (pictures)
- Architecture revision: website now owns album creation (was MCP-only). Added session-authed GET/POST /api/albums. Shared api/_lib/auth.js (getSessionUser via better-auth auth.api.getSession) + api/_lib/db.js (pg pool, bypasses RLS server-side)
- Collections page: fetches /albums, renders album grid, "+ Create album" button → CreateAlbumModal (name + optional search query) → POST → list updates
- Verified: npm run build (104 modules, 0 errors) + node --check on all api files. Backend runs only on Vercel (local proxies /api to prod), so functional test is post-deploy on prod

## 2026-06-07 — Login redirects to dashboard
- Files changed: src/pages/Login.jsx
- Added useSession guard: authenticated users hitting /login now redirect straight to /dashboard (isPending shows loading). Fresh Google logins already use callbackURL '/dashboard'.
- Verified via npm run build (0 errors)

## 2026-06-07 — P0 + P1: dashboard schema & shell
- Files changed: supabase migration `dashboard_core_schema`; src/lib/api.js, src/App.jsx; new src/pages/dashboard/{DashboardLayout,CollectionsPage,CollectionDetailPage,AlbumDetailPage,SlideshowsPage,SlideshowDetailPage,SettingsPage,DeveloperPage}.jsx; new src/components/dashboard/{Sidebar,EmptyState,PlanBadge,TikTokConnectCard,ApiKeyTable}.jsx; styles.css (dashboard section); removed src/pages/Dashboard.jsx
- P0: applied migration to Supabase (project bxwhpuekacromnzhqrzt) — 10 tables (collections, albums, images, slideshows, slides, subscriptions, api_keys, tiktok_connections, autopilots, pinterest_cache), all user_id text FK to "user"(id), RLS enabled deny-all (service-role only), user_id/FK indexes, private storage bucket slidr-media
- P1: nested route tree under /dashboard (ProtectedRoute) → collections/slideshows/settings/developer + detail routes; sidebar nav with active states; read-only empty states (data comes from MCP); Settings has working sign out + plan badge + TikTok connect card; Developer page lists /api/v1 endpoints + api key table placeholder
- Verified via `npm run build` (103 modules, 0 errors). Live preview not usable: dashboard is behind Google-OAuth ProtectedRoute, and preview harness port clashes with vite.config server.port 4000
- No data wiring yet (that's P2/P3); api.js wrapper in place for next phase

## 2026-06-07 — Dashboard & app roadmap (plan only)
- Files changed: docs/dashboard-plan.md (new)
- Wrote planning doc for the user dashboard: Collections→Albums→Images, Slideshows→Slides, Settings (plan/sign out/TikTok connect), Developer page (Slidr's own API + keys)
- Decisions locked: own Supabase backend, plan-document-only deliverable, Slidr exposes its own API
- Key constraint captured: Better Auth (not Supabase Auth) → ownership enforced in /api layer with service role, RLS deny-anon as defense-in-depth
- Proposed 9-phase delivery (P0 migrations … P8 TikTok automation); no app code written
- Revision: dropped Vyral dependency — slidr builds its own engine. Pinterest scraping for images, render engine deferred (pluggable renderSlide). Added §7a Engine, pinterest_cache table, P2e phase, reworked §9 open decisions
- Revision 2: scraper already exists as external deployed HTTP service with self-contained proxy rotation; slidr calls it via searchProvider client (PINTEREST_SCRAPER_URL/_TOKEN) + scrape cache. Pinterest official API approval pending (searchProvider seam enables swap). Removed scrape-hosting/proxy risks from §9
- Revision 3: architecture split — MCP server is the engine (does all content writes via /api/v1 with API-key auth); website is a read-only VIEWER (session-authed GET /api/*) + auth + TikTok OAuth only. Decided website reads via session GET endpoints (not direct Supabase) — Better Auth has no auth.uid() so server-side seam is less code + safer. Added §1a component diagram, rewrote §4 into Action/Read/Website-action seams, split §8 into [Website] P1–P7 and [Action API/MCP] Pe1–Pe4 tracks, added §9.5 API-key bootstrap (key creation must live on website)

## 2026-06-04 — Add Better Auth email/password login flow
- Files changed: api/auth/[...all].js, src/lib/auth-client.js, src/pages/Login.jsx, src/pages/Signup.jsx, src/pages/Dashboard.jsx, src/components/ProtectedRoute.jsx, src/App.jsx, src/components/Navbar.jsx, styles.css, vercel.json, .gitignore
- Added Better Auth + pg; created Supabase project "slidr" (bxwhpuekacromnzhqrzt); applied user/session/account/verification schema
- Vercel API route at /api/auth/[...all] handles all auth; React client via better-auth/react
- /login and /signup are dedicated pages; /dashboard is protected (redirects to /login if unauthenticated)
- Navbar is auth-aware: shows email + sign out when logged in, sign in / get started when logged out
- .env.local created with DATABASE_URL placeholder — user must fill in DB password from Supabase dashboard

<!-- Append entries here. Format:
## YYYY-MM-DD — short title
- Files changed: <list>
- What changed and why
-->
## 2026-06-08 — add_album_images MCP tool
- Files changed: api/mcp.py, api/_lib/db.py, api/_lib/storage.py, requirements.txt
- Added batch image upload tool: fetches URLs, re-encodes as JPEG (Pillow, strips EXIF), uploads to slidr-media bucket, inserts images rows. Max 20 URLs per call. Added upload_bytes() to storage.py and add_image() to db.py.

## 2026-06-08 — Retire Vercel MCP handler
- Files changed: api/mcp.py (deleted), vercel.json
- Removed old Python MCP handler and its /mcp rewrite. Cloud Run (mcp_server/) is now the single MCP endpoint. Vercel keeps frontend + OAuth/auth + .well-known discovery untouched.

## 2026-06-11 — Monorepo restructure (frontend/ + root api backend)
- Files changed: moved src/, index.html, privacy.html, styles.css, vite.config.js, public/ → frontend/; new frontend/package.json (FE deps) + frontend/package-lock.json; root package.json slimmed to backend/api deps; vercel.json (installCommand/buildCommand/outputDirectory → frontend/)
- What changed and why: reorganized into a monorepo layout while keeping a single Vercel project. Frontend (Vite SPA) now lives in frontend/ with its own package.json; the backend stays as Vercel serverless functions in /api at the repo root (Vercel requires functions at the build root, so no literal backend/ sibling). Vercel build redirected into frontend/; functions resolve deps from the root package.json. mcp_server/ (Python scraper on Cloud Run) and the api/mcp.js MCP endpoint left unchanged. Verified frontend builds (vite build OK) and TikTok verification txt files still emitted to dist root.

## 2026-06-11 — MCP setup page + banner link
- Files changed: frontend/src/pages/McpSetup.jsx (new), frontend/src/App.jsx (route /mcp), frontend/src/components/Banner.jsx (Link → /mcp), frontend/styles.css (mcp page styles)
- What changed and why: the home banner ("Automate your TikTok slideshows with AI") now links to a new /mcp page (resolves to slidr.cloud/mcp) with a 3-step guide to connect Slidr's MCP server to a coding agent: (1) get API key from /dashboard/developer, (2) add the http MCP config pointing to https://slidr.cloud/api/mcp with a Bearer token, (3) restart + verify via verify_connection. Internal react-router route, domain-agnostic. Build verified (vite build OK).

## 2026-06-11 — Make entire banner clickable
- Files changed: frontend/src/components/Banner.jsx (whole banner is now a Link to /mcp), frontend/styles.css (a.banner override: block, no underline, pointer)
- What changed and why: previously only the banner text linked to /mcp; now clicking anywhere on the banner bar navigates to /mcp. Build verified.

## 2026-06-11 — Redesign /mcp page to match vyral.farm/mcp
- Files changed: frontend/src/pages/McpSetup.jsx (full rebuild), frontend/styles.css (mcp hero/section/clients/tools/band styles)
- What changed and why: restructured /mcp into a marketing-style layout mirroring vyral.farm/mcp — hero with dual CTA, "Works with the clients you already use" chip grid, "Connect in three steps" (open connector settings → paste https://slidr.cloud/api/mcp → sign in with Google or API key), "What your agent can do" grouped tool list (verify_connection; list_albums/create_album/get_album_pictures/add_album_images; search_images; create_slideshow), and a closing CTA band. Uses Slidr's real MCP tools + dark/orange tokens. Build verified.

## 2026-06-11 — Onboarding flow spec (draft)
- Files changed: docs/onboarding-flow-spec.md (new)
- Wrote a pages-only onboarding flow spec (7 screens) anchored on Goals/Niche, supporting both solo creators and teams. No code. Open questions on team invites, plan selection, OAuth, niche taxonomy.

## 2026-06-11 — Onboarding flow spec v2 (6-page founder flow)
- Files changed: docs/onboarding-flow-spec.md
- Rewrote spec as 6-page flow (goal, stage, marketing activity, frequency, bottleneck, recommendation). Marked Q1/3/5 multi-select, Q2/4 single-select, page 6 same copy for all. Added two-column layout (left: questions, right: blank graphic placeholder).

## 2026-06-11 — Onboarding flow pages (build)
- Files changed: frontend/src/pages/Onboarding.jsx (new), frontend/src/App.jsx, frontend/styles.css, frontend/src/components/{Hero,CTAStrip,Pricing,Navbar,Footer}.jsx
- Built 6-page onboarding flow at /onboarding: 5 question steps (Q1/3/5 multi-select, Q2/4 single-select) + recommendation page with Start button -> /login -> /dashboard/collections. Two-column layout (questions left, blank graphic placeholder right) with step indicator + progress bars. Wired all Get started / Start free CTAs (Hero, CTAStrip, Pricing x3, Navbar, Footer) to /onboarding. Verified via prod build (vite build OK, 107 modules).

## 2026-06-11 — Scripts tab (script collections + pages)
- Files changed: api/scripts.js, api/scripts/[id].js, api/scripts/[id]/pages.js, frontend/src/pages/dashboard/ScriptsPage.jsx, frontend/src/pages/dashboard/ScriptCollectionDetailPage.jsx, frontend/src/components/dashboard/CreateScriptCollectionModal.jsx, frontend/src/components/dashboard/Sidebar.jsx, frontend/src/App.jsx, frontend/styles.css
- Added a Scripts tab to the dashboard. Users create named script collections; inside a collection an "Add script" form saves text as Page 1…10. Server caps each collection at 10 pages (button disables at the limit with a notice).
- New Supabase tables: public.script_collections and public.scripts (uuid PKs, user_id text FK to public.user, scripts.position = page number, content text). Created in project bxwhpuekacromnzhqrzt, RLS enabled, mirroring the albums pattern (pg Pool + getSessionUser auth).

## 2026-06-11 — Localhost dev login (skip OAuth)
- Files changed: api/_lib/auth.js, api/dev-login.js, frontend/src/pages/Login.jsx
- Added a localhost-only test login so the dashboard can be used without Google OAuth. Email/password is enabled in better-auth only when VERCEL_ENV is development/unset (and DISABLE_DEV_LOGIN != 1). /api/dev-login seeds + signs in a test account (dev@slidr.local) via better-auth and forwards the real session cookie, then redirects to /dashboard. Endpoint returns 404 on any deployed env and unless the request host is localhost. A "Dev login (skip OAuth)" button shows on /login only when hostname is localhost.

## 2026-06-11 — Express backend (scripts), step 1 of Railway migration
- Files changed: backend/package.json, backend/.gitignore, backend/README.md, backend/src/index.js, backend/src/lib/db.js, backend/src/lib/auth.js, backend/src/routes/scripts.js
- Scaffolded an Express API in backend/ that ports the 3 scripts endpoints (list/create, get/rename/delete, add page with 10-page cap). better-auth runs as the session "checker" only (getSessionUser); login/cookie still issued by Vercel. db.js auto-disables SSL for localhost/sslmode=disable (fixes the local "server does not support SSL" error). Frontend untouched — reached later via a Vercel /api/scripts/* rewrite to Railway.
- Verified locally against live Supabase: GET /health 200 (db up), GET /api/scripts 401 without cookie, and a full authenticated flow (list/create/add-page/get/delete) using a minted better-auth cookie — proving cross-instance cookie validation (the mechanism Railway will rely on).
- Next: user creates Railway project (root dir backend/, env vars incl. matching BETTER_AUTH_SECRET + DATABASE_URL), then add the vercel.json rewrite and verify in prod. Existing Vercel api/scripts files kept as fallback until cutover.

## 2026-06-11 — Cut scripts traffic over to Railway
- Files changed: vercel.json, .vercelignore, app_log/progress.md
- Added vercel.json rewrites: /api/scripts and /api/scripts/* now proxy to https://slidr-production.up.railway.app (Express backend). Excluded api/scripts* and api/dev-login.js via .vercelignore (16 -> 12 functions, under Hobby cap; files kept in repo as fallback). Verified public Railway endpoints: /health 200 db up, /api/scripts 401 without cookie. Frontend untouched; same-origin proxy preserves the better-auth session cookie.

## 2026-06-11 — Migrate Albums to Express backend (step 1: backend)
- Files changed: backend/package.json, backend/src/index.js, backend/src/lib/storage.js, backend/src/routes/albums.js, backend/src/routes/images.js
- Ported albums + images endpoints to the Express backend: GET/POST /api/albums, GET/PATCH/DELETE /api/albums/:id, POST /api/albums/:id/images (binary upload via express.raw), DELETE /api/images/:id. Added Supabase storage helper (signed URLs, bucket upload/remove) and @supabase/supabase-js dep. Auth = session checker (getSessionUser), same as scripts.
- Verified locally against live Supabase: list/create/upload(201 w/ signed URL)/detail/delete-image/delete-album all pass. Cutover (vercel rewrite + .vercelignore) is a separate step so Railway has the routes before traffic flips.

## 2026-06-11 — Migrate Albums to Express backend (step 2: cutover)
- Files changed: vercel.json, .vercelignore, app_log/progress.md
- vercel.json now rewrites /api/albums, /api/albums/*, /api/images/* to the Railway backend. .vercelignore excludes api/albums*, api/images/ (Vercel 12 -> 8 functions; api/v1/albums.js stays — separate public path). Railway already had albums routes live (verified 401) before flipping the proxy, so no albums downtime.

## 2026-06-11 — Codify Express/Railway convention + close session
- Files changed: CLAUDE.md, graphify-out/*
- Added "Backend — Express on Railway" section to CLAUDE.md: all NEW endpoints go in backend/ Express routes (not new Vercel api/ functions); documented the add-endpoint steps + Railway env vars. Fixed session-end command to `graphify update .`. Migration frozen here by user decision (scripts/albums/images on Railway; auth/mcp/oauth/api-keys/v1 stay on Vercel — 8 functions). Rebuilt graph (251 nodes, 282 edges, 60 communities).

## 2026-06-12 — MCP welcome/onboarding flow
- Files changed: api/mcp.js
- Added three MCP tools: welcome (first-timer detection), get_tutorial (static guide), set_intro_preference (skip flag). Backed by new public.user_mcp_prefs Supabase table (applied via migration).

## 2026-06-12 — TikTok multi-account support
- Files changed: backend/src/routes/tiktok.js, frontend/src/components/dashboard/TikTokConnectCard.jsx, frontend/styles.css; DB migration tiktok_connections_multi_account
- Dropped unique(user_id) on tiktok_connections, added unique(user_id, open_id) so one Slidr user can link multiple distinct TikTok accounts (no dupes of the same account).
- callback upsert now conflicts on (user_id, open_id); status returns { accounts: [...] }; disconnect takes open_id in body and deletes by (user_id, open_id).
- Card renders one row per connected account with its own Disconnect button plus an "Add another account" link to /api/tiktok/connect.

## 2026-06-12 — Revert TikTok to single account
- Files changed: backend/src/routes/tiktok.js, frontend/src/components/dashboard/TikTokConnectCard.jsx, frontend/src/pages/dashboard/SettingsPage.jsx, frontend/styles.css; DB migration tiktok_connections_revert_single_account
- Multi-account UX wasn't seamless (TikTok auto-reauthorizes the logged-in account), so reverted to one TikTok account per user.
- DB: dropped unique(user_id, open_id), de-duped, restored unique(user_id). Backend: callback upserts on (user_id), status returns {connected, username, avatar_url}, disconnect deletes by user_id. Frontend: single-account card, removed connection count + add-account link and their styles.

## 2026-06-12 — MCP saves agent scripts to Script section
- Files changed: api/mcp.js
- Added saveScript() helper that writes a script_collections row + one scripts page per caption (mirrors the manual Script tab model).
- create_slideshow now auto-saves its captions as a script (non-fatal if it errors; slideshow still succeeds) and notes the script id in its result.
- Added a standalone create_script(name, pages[]) MCP tool so the agent can save a script without building a slideshow. One caption = one page.
- Updated server INSTRUCTIONS to mention script persistence.

## 2026-06-12 — Free-user limits
- Files changed: backend/src/lib/limits.js (new), backend/src/routes/albums.js, backend/src/routes/scripts.js, frontend/src/lib/limits.js (new), frontend/src/lib/api.js, frontend/src/components/dashboard/UpgradeModal.jsx (new), frontend/src/pages/dashboard/CollectionsPage.jsx, frontend/src/pages/dashboard/ScriptsPage.jsx, frontend/src/pages/dashboard/AlbumDetailPage.jsx, frontend/src/components/dashboard/CreateAlbumModal.jsx, frontend/src/components/dashboard/CreateScriptCollectionModal.jsx, frontend/styles.css
- Added lifetime free-tier caps enforced on the backend: 5 albums, 10 images/album, 3 script collections. All accounts are free for now, so caps apply to everyone (gate on plan when paid tiers land).
- Backend returns 403 {code:LIMIT_REACHED} on the create endpoints; frontend api client now surfaces err.code/err.status.
- Frontend pre-checks counts and shows a new UpgradeModal ("Upgrade your account to get more space") with a CTA to /#pricing; also falls back to the modal if a 403 LIMIT_REACHED slips through.
- Slideshow cap (7) deferred: slideshows are only created via the MCP (api/mcp.js), which the user chose to handle later.

## 2026-06-12 — Fix MCP OAuth login resume
- Files changed: frontend/src/pages/Login.jsx, api/dev-login.js
- MCP connect failed: better-auth redirects unauthenticated authorize requests to
  /login?<oauth params>, but Login.jsx hardcoded callbackURL '/dashboard', so after
  Google sign-in the user landed on the dashboard and the authorize flow never
  resumed (no code issued, Claude connector never completed).
- Fix: when OAuth params (client_id + response_type) are present in /login's URL,
  set post-login destination to /api/auth/mcp/authorize?<same params> so better-auth
  resumes and issues the code. Also handles the already-signed-in case via a full
  redirect. dev-login now honors a same-origin ?next= for the same resume.

## 2026-06-07 — Reverse-engineered Vyral MCP (core pipeline spec)
- Files changed: docs/vyral-mcp-spec.md (new)
- Inspected all 25 Vyral MCP tool schemas (read-only, no tool calls). Wrote a core-pipeline spec: reverse-engineered data model (collections/images/slideshows/slides), exact tool contracts (search_pinterest/create_collection/add_collection_image/build_slideshow/update_slide/download), the end-to-end loop, a mapping onto slidr's existing albums+images+Supabase model, the renderer gap (build_slideshow is not exposed — must be built; recommended @napi-rs/canvas), proposed slideshows/slides SQL + /api/v1 endpoints, and gotchas (no-emoji captions, reject baked-in-text images, slideshow-wide textPosition). Image sourcing is the swap point for the user's own image-search library.

## 2026-06-12 — Post slideshows to TikTok (global + button)
- Files changed: backend/src/routes/tiktok.js, backend/src/routes/tiktok-media.js (new), backend/src/index.js, vercel.json, frontend/src/pages/dashboard/DashboardLayout.jsx, frontend/src/components/dashboard/PostToTikTokModal.jsx (new), frontend/styles.css
- Added a global floating circular + button on all dashboard screens that opens a modal. Modal checks /api/tiktok/status; if not connected it shows a Connect TikTok button, otherwise lists slideshows for selection with an editable caption. Posting calls new POST /api/tiktok/publish, which uploads the slideshow to TikTok drafts (MEDIA_UPLOAD / PHOTO via PULL_FROM_URL). Images are served through a new HMAC-guarded public proxy /api/tiktok-media/:slideId (signs the Supabase URL server-side) so TikTok can pull from a verifiable domain.
- NOTE: requires verifying the Railway domain as a URL-prefix property in the TikTok developer portal before PULL_FROM_URL works.

## 2026-06-13 — Stripe payment plans (hosted Checkout)
- Files changed: backend/src/lib/plans.js (new), backend/src/lib/stripe.js (new), backend/src/routes/billing.js (new), backend/src/lib/limits.js, backend/src/index.js, backend/src/routes/albums.js, backend/src/routes/scripts.js, backend/package.json (stripe dep), vercel.json, frontend/src/pages/dashboard/SettingsPage.jsx, frontend/src/components/dashboard/UpgradeModal.jsx, frontend/styles.css; DB: new public.subscriptions table (Supabase project bxwhpuekacromnzhqrzt)
- Added pure-Stripe subscription billing for the 3 existing tiers (Starter/Growth/Scale). New /api/billing router: GET /status, POST /checkout (hosted Checkout session), POST /portal (Customer Portal). Raw-body webhook mounted in index.js before express.json() handles checkout.session.completed + customer.subscription.updated/deleted, upserting public.subscriptions. Usage limits in limits.js now resolve per-user via getLimitsForUser() so paid plans unlock higher caps; free users keep FREE_LIMITS. SettingsPage shows real plan/status and Upgrade (UpgradeModal plan picker) / Manage billing buttons.
- Pending before deploy: set Railway env vars STRIPE_SECRET_KEY, STRIPE_WEBHOOK_SECRET, STRIPE_PRICE_STARTER/GROWTH/SCALE; create products/prices in Stripe; point Stripe webhook at https://slidr-production.up.railway.app/api/billing/webhook.

## 2026-06-13 — Feedback button
- Files changed: backend/src/routes/feedback.js (new), backend/src/index.js, backend/package.json, frontend/src/components/FeedbackButton.jsx (new), frontend/src/App.jsx, frontend/styles.css, vercel.json
- Floating feedback button top-right (all pages). Modal with textarea → POST /api/feedback → nodemailer Gmail SMTP → thesuper2021@gmail.com. In-memory rate limit 1/min per IP/user.

## 2026-06-13 — Switch feedback email from Gmail SMTP to Resend
- Files changed: backend/src/routes/feedback.js, backend/package.json, backend/package-lock.json
- Gmail SMTP via nodemailer hung with no timeout (missing/invalid FEEDBACK_EMAIL_* env vars on Railway), so /api/feedback never responded and the UI stuck on "Sending…". Replaced with Resend API: fast failure, explicit 500 if RESEND_API_KEY missing, 502 on send error. Removed nodemailer dep. New env vars on Railway: RESEND_API_KEY (required), FEEDBACK_EMAIL_FROM (optional, defaults to onboarding@resend.dev).

## 2026-06-13 — Local full-stack dev with working sign-in
- Files changed: frontend/vite.config.js, frontend/src/pages/Login.jsx, package.json, .claude/launch.json
- Problem: `npm run dev:frontend` (plain Vite) proxied ALL /api — including auth — to prod, so local sign-in never set a localhost session. Two further blockers found while fixing: (1) `vercel dev` does NOT load root .env.local, so Better Auth booted with no BETTER_AUTH_URL/DATABASE_URL/secret; (2) api/dev-login.js is excluded by .vercelignore (Hobby 12-fn cap), so the "Dev login" button's /api/dev-login 404s even locally; (3) the locally-minted session is rejected (401) by the prod Railway backend because .env.local's BETTER_AUTH_SECRET ≠ Railway's (Better Auth signs the session cookie; Supabase DB is shared but the signing secret isn't).
- Solution — full local 3-process stack via `npm run dev:local` (concurrently):
  - dev:api = `dotenv -e .env.local -- vercel dev --listen 3001` — Better Auth issuer (email + Google). dotenv injects .env.local into the function env (vercel dev won't on its own).
  - dev:backend = `node --watch backend/src/index.js` — Express data APIs on :8080. It already self-loads ../../.env.local, so it shares the same Supabase prod DB AND the same BETTER_AUTH_SECRET that minted the cookie → validates the local session (200) and serves real prod data.
  - dev:web = Vite on :4000 with VITE_API_TARGET=http://localhost:3001 and VITE_BACKEND_TARGET=http://localhost:8080.
  - vite.config.js: proxy now routes the 8 Express data routes (scripts/albums/images/slideshows/tiktok/tiktok-media/billing/feedback) → :8080 and everything else under /api (auth, api-keys, mcp, oauth, v1) → :3001. Defaults unchanged (no env → all /api → prod) so existing workflows still work.
  - Login.jsx: "Dev login (skip OAuth)" button now signs in via authClient.signIn.email (dev@slidr.local, seeds with signUp on first run) instead of the .vercelignore'd /api/dev-login.
  - New root devDeps: concurrently, cross-env, dotenv-cli. Added .claude/launch.json "slidr-local" config (runs dev:web on :4000).
- Verified end-to-end: Dev login → /dashboard as dev@slidr.local, Collections page loads, /api/scripts|albums|slideshows all 200 from local :8080 (proved cookie minted on :3001 is accepted by :8080 via shared secret; /health db up).
- Secrets wired into .env.local (gitignored, per-dev) by pulling slidr's Railway prod vars via `railway variables --json` (filtered to STRIPE_*/TIKTOK_*/RESEND_*, appended only missing keys). STRIPE_SECRET_KEY is a TEST key, so local billing is safe. After wiring, /api/billing/status and /api/tiktok/status both 200 on local :8080. Did NOT copy Railway's APP_URL (billing.js falls back to BETTER_AUTH_URL=localhost:4000 for Stripe return URLs). Remaining local caveats: Stripe webhooks need `stripe listen` forwarding (subscription status won't auto-update locally); TikTok Connect + Google OAuth redirect URIs point at prod, so those OAuth round-trips need a localhost redirect registered in the respective dev portals.

## 2026-06-14 — Local MCP server testing + scraper + OAuth localhost fix
- Files changed: api/mcp.js, api/oauth-authorization-server.js, api/oauth-protected-resource.js, frontend/vite.config.js, package.json (+ .env.local local-only: SCRAPER_URL, SCRAPER_API_KEY)
- The MCP server is api/mcp.js (StreamableHTTP, stateless), served by vercel dev → reachable at http://localhost:3001/api/mcp (or :4000/api/mcp). Auth = OAuth Bearer token (oauthAccessToken table); it does NOT accept API keys. For quick local testing without the OAuth dance, mint a row in oauthAccessToken for the dev user and pass it as Authorization: Bearer <token> (MCP Inspector "Bearer Token" mode, or curl JSON-RPC). Verified: 401 w/o token, initialize/tools/list OK, verify_connection→dev@slidr.local, list_albums OK.
- OAuth localhost fix: oauth-authorization-server.js, oauth-protected-resource.js and the mcp.js WWW-Authenticate header hardcoded https://${host}; now emit http:// when host is localhost/127.0.0.1/[::1]. Verified :3001 metadata returns http://localhost:3001 URLs. Also added /.well-known/oauth-authorization-server + /.well-known/oauth-protected-resource to the Vite proxy (prod serves these via vercel.json rewrites; locally they must reach vercel dev or the SPA fallback returns index.html and connector discovery fails). So a real MCP client can OAuth against http://localhost:4000/api/mcp after a dev:local restart.
- Scraper wired for create_slideshow/search_images: run mcp_server/server.py locally (FastAPI, uvicorn server:app on :8081). Added dev:scraper script (dotenv -e .env.local -- python -m uvicorn server:app --app-dir mcp_server --host 127.0.0.1 --port 8081) and included it in dev:local (now 4 procs: api, backend, scraper, web). .env.local gets SCRAPER_URL=http://localhost:8081 + SCRAPER_API_KEY=localdevscraperkey (same key both sides). Verified scraper /health ok and /render returns a 64KB JPEG (wrong key → 401). Caveat: server.py looks for DejaVuSans-Bold by Linux path/name; on Windows it falls back to PIL load_default (tiny captions) unless DejaVu is installed — render works, just small text locally.

## 2026-06-14 — React Doctor top-3 security pass (branch fix/react-doctor-top3)
- Files changed: backend/src/routes/albums.js
- #2 raw-sql-injection-risk @ albums.js:43 (WARN) — REAL FIX. The flagged `${previewSubquery}` interpolated a SQL fragment, but that fragment was a hardcoded module constant with zero user input, and the only user value (req.user.id) was already bound via $1 — not actually exploitable. Removed the `previewSubquery` const and inlined the identical static subquery into both GET '/' queries, eliminating the string-built SQL shape. No behavior change, no rule suppression.
- #1 repository-secret-file @ .env.local:14 (ERROR) — REVIEWED FALSE POSITIVE. The rule title says "checked into repository", but `.env.local` is NOT tracked by git, was never committed, and is gitignored via `.gitignore:7` (`.env*`). Verified with `git ls-files --error-unmatch` (no match) and `git log --all -- .env.local` (empty). The Stripe key it contains is a TEST key (sk_test_), local-only. No repo exposure; correct action is to leave it (no history rewrite / no rotation of a non-leaked secret). The scanner flags the on-disk file without checking git status.
- #3 mcp-tool-capability-risk @ api/mcp.js:129 (WARN) — REVIEWED FALSE POSITIVE. Line 129 is the generic `server.tool(...)` registration inside makeRegister(), not a tool itself. The actual registered tools (verify_connection, list_albums, create_album, etc.) only read/write the caller's own albums scoped by userId via parameterized queries; none expose filesystem, shell, arbitrary-network, or code-execution capability.
- Verification: re-ran `npx react-doctor@latest --verbose` (v0.5.5). Total 50 → 49; diff confirms the ONLY resolved finding is raw-sql@albums.js:43 and the ONLY "new" entries are the two pre-existing js-flatmap-filter findings shifting line numbers (59→62, 150→153) from the +3 lines my inlining added — i.e. zero regressions. False positives #1/#3 remain by design (clearing them would require suppression, which was explicitly out of scope).
- CI: kept the already-staged advisory workflow .github/workflows/react-doctor.yml (millionco/react-doctor@v2) as-is per user — comments on PRs, never blocks merges.
- Remaining 49 issues (follow-up, separate branch): 19x unused-file, 14x js-flatmap-filter, 6x unused-export, 4x async-await-in-loop, 1x prefer-module-scope-pure-function, 1x no-tiny-text, 1x js-combine-iterations, 1x js-min-max-loop, plus the 2 reviewed false positives. Mostly low-severity perf/maintainability; unused-file/unused-export need care (dynamic imports / build refs) before deleting.

## 2026-06-14 — Script templates (admin-authored, copy-on-edit)
- Files changed: backend/src/routes/scripts.js, backend/src/routes/admin.js, frontend/src/pages/dashboard/ScriptsPage.jsx, frontend/src/pages/dashboard/ScriptCollectionDetailPage.jsx, frontend/src/pages/admin/AdminPage.jsx; DB migration script_collection_templates
- Mirrors Template Albums for scripts. DB: added script_collections.is_template (default false), made script_collections.user_id and scripts.user_id nullable so templates have user_id=null.
- Backend scripts.js: GET / now unions user collections + templates (is_template flag); loadCollection allows templates read-only; GET /:id reads template pages; PATCH/DELETE/pages return 403 on templates; new POST /:id/use copies a template (+all pages) into the caller's own collection (enforces scriptCollections limit).
- Backend admin.js: added admin-only /script-templates CRUD (list, create, get+pages, add page, delete page, delete template), gated by existing requireAdmin.
- Frontend: ScriptsPage badges templates and excludes them from the collection limit count; detail page renders templates read-only with a "Use this template" copy button; AdminPage gained Album/Script tabs with a ScriptTemplatesPanel for authoring template scripts.

## 2026-06-15 — Wire Create Slideshow wizard → Cloud Run render → 9:16 preview
- Files changed: backend/src/routes/slideshows.js, frontend/src/pages/dashboard/CreateSlideshowPage.jsx, mcp_server/server.py, mcp_server/fonts/TikTokSans.ttf (new)
- mcp_server/server.py /render: cover-crop every source to 1080x1920 (9:16) before drawing; caption now left-aligned at 6% left / 22% top, font w//15, soft drop shadow (no hard outline), 82% wrap; bundled TikTok Sans Bold (variable font, set_variation_by_name("Bold")) loaded before DejaVu fallback. Matches reference TikTok captions. Takes effect only after Cloud Run redeploy.
- backend slideshows.js: new POST /api/slideshows { scriptId, pictureIds[] }. Loads script pages (templates readable), resolves ordered pictures (owned or template album), creates slideshows row, renders each page onto its picture in parallel via SCRAPER_URL/render (X-API-Key SCRAPER_API_KEY), uploads JPEG to storage, inserts slides, sets thumbnail to first slide. Returns slides with signed URLs for immediate preview. Mirrors api/mcp.js create_slideshow.
- CreateSlideshowPage.jsx: added 4th "Preview" step. Review Continue → POST /slideshows (Building… state) → renders 9:16 frames grid of returned slides + "View in Slideshows" link to /dashboard/slideshows/:id.
- Branch feat/slideshow-render-endpoint. Verified: backend node --check, frontend vite build pass. Needs Railway env SCRAPER_URL + SCRAPER_API_KEY (already used by MCP) and a Cloud Run redeploy for the new caption style.

## 2026-06-15 — Name slideshow before rendering
- Files changed: frontend/src/pages/dashboard/CreateSlideshowPage.jsx, backend/src/routes/slideshows.js
- Added a "Slideshow name" input on the Review step (auto-prefilled "Slideshow — <script name>"); name is required before Continue and passed into POST /api/slideshows so the slideshow is created named. Preview step shows the named result. Removed the unused PATCH /api/slideshows/:id rename route.

## 2026-06-15 — Download slideshow as ZIP
- Files changed: backend/src/routes/slideshows.js, backend/package.json, backend/package-lock.json, frontend/src/pages/dashboard/SlideshowsPage.jsx, frontend/styles.css
- New GET /api/slideshows/:id/download streams a .zip of all slides (ordered, named 01.jpg, 02.jpg…) via archiver (store mode — JPEGs already compressed); downloads each slide from Supabase storage and appends. Owner-only.
- SlideshowsPage: download button on each card (hover, left of delete) fetches the zip with credentials and triggers a browser download; spinner while in progress. Added .album-card__download styles + spin keyframe.
- New backend dep: archiver. Verified node --check + vite build.

## 2026-06-15 — Fix slideshow redirect + download

- Files changed: frontend/src/pages/dashboard/CreateSlideshowPage.jsx, frontend/src/pages/dashboard/SlideshowsPage.jsx, backend/src/routes/slideshows.js
- CreateSlideshowPage: after successful POST /api/slideshows, now navigates directly to /dashboard/slideshows/:id instead of staying on the creation page at step 3.
- Download: removed backend archiver-based /download endpoint (archiver v8 is ESM; createRequire workaround returned a non-callable namespace object → 500 on every download). Replaced with client-side JSZip matching the AlbumDetailPage "Download all" pattern — fetches signed slide URLs in parallel, zips in-browser, triggers download. No backend changes needed. Verified working in production.

## 2026-06-15 — Per-slide caption Y variance
- Files changed: mcp_server/server.py, backend/src/routes/slideshows.js
- Caption vertical anchor now varies per slide instead of a fixed 22% on every page. Renderer accepts optional slide_index; slide 0 anchors high (12%), later slides pick a random Y within a band bounded by 12% top and 80% bottom minus the text block height, so long captions never clip. Backend passes the page index as slide_index. slide_index=None preserves legacy fixed behavior.

## 2026-06-15 — Caption top spacing
- Files changed: mcp_server/server.py
- Increased caption min_top by 10px (round(h*0.12) + 10) so text cannot anchor too high near the top edge.

## 2026-06-15 — Caption fit-to-frame overflow guard
- Files changed: mcp_server/server.py
- Added auto-shrink fit loop: font size reduces (down to 28px floor) until no line exceeds wrap width (incl. unbreakable long words/URLs) and the block fits the vertical band, so captions never leak off the photo.

## 2026-06-15 — Script page edit + delete with re-sequencing
- Files changed: backend/src/routes/scripts.js, frontend/src/pages/dashboard/ScriptCollectionDetailPage.jsx
- Added PATCH /scripts/:id/pages/:pageId (edit a page) and DELETE /scripts/:id/pages/:pageId. Delete runs in a transaction and renumbers remaining pages to stay contiguous 1..N (deleting page 1 of two makes old page 2 become page 1); returns the updated page list.
- Frontend: per-page Edit/Delete buttons in ScriptCollectionDetailPage (hidden for read-only templates). Edit reuses the inline title+subtitle dual-input form, splitting existing content on the blank-line delimiter. Delete shows a confirm modal, then replaces local scripts with the re-sequenced list from the API.


## 2026-06-16 — Fix TikTok photo_pull_failed by pre-uploading images to public Supabase bucket
- Files changed: backend/src/routes/tiktok.js, backend/src/lib/storage.js, vercel.json
- Root cause: TikTok's crawler IPs are blocked by Railway/Cloudflare at the network level, so on-demand image serving from Railway never worked
- Fix: During publish, pre-fetch each slide, transcode to JPEG, upload to public `tiktok-media` Supabase bucket; vercel.json rewrite now proxies /api/tiktok-media/* to Supabase public CDN; TIKTOK_MEDIA_BASE_URL must be set to https://slidr.cloud on Railway

## 2026-06-16 — First slide left-middle in renderer
- Files changed: mcp_server/server.py
- First slide (slide_index == 0) now anchors vertically centered ("left-middle") instead of high; left alignment was already the default. All other slides keep random vertical placement; legacy null index unchanged.

## 2026-06-16 — Tighten random caption placement toward center
- Files changed: mcp_server/server.py
- Non-first slides now jitter within +/-10% of frame height around the vertical center instead of the full 0.12h-0.80h band, so captions no longer sit too high or too low.

## 2026-06-16 — Remove API keys (programmatic access)
- Files changed: deleted api/api-keys.js, api/api-keys/[id].js, api/_lib/apikey.js, api/v1/albums.js, api/v1/me.js, frontend/src/components/dashboard/ApiKeysCard.jsx; edited frontend/src/pages/dashboard/SettingsPage.jsx (removed ApiKeysCard import + render), frontend/vite.config.js (stale comments)
- Why: user does not want anyone using the site programmatically via the public REST API. Audit confirmed API keys only powered /api/v1/* (key-authed REST). Normal website uses Better-Auth sessions; MCP uses OAuth tokens — both unaffected. MCP intentionally kept. api_keys DB table left dormant (not dropped).

## 2026-06-17 — Add Vercel Speed Insights + Web Analytics
- Files changed: frontend/package.json, frontend/package-lock.json, frontend/src/main.jsx
- Installed @vercel/analytics and @vercel/speed-insights; mounted <Analytics /> and <SpeedInsights /> at the React root in main.jsx so Vercel auto-collects analytics + perf metrics for the deployed frontend.

## 2026-06-17 — Add MCP dashboard tab
- Files changed: frontend/src/pages/dashboard/McpPage.jsx (new), frontend/src/App.jsx, frontend/src/components/dashboard/Sidebar.jsx
- Added an "MCP" tab to the dashboard sidebar (/dashboard/mcp) with the MCP server URL, connect-in-3-steps, supported clients, and the tool catalog. Reuses existing mcp-* and dash-card CSS. Build passes.

## 2026-06-17 — Open MCP connection to all users, paywall moved to tools
- Files changed: api/mcp.js
- Removed the connection-level 402 paywall that blocked free users from connecting at all (this was the "Slidr returned an error when connecting" OAuth failure). Every authenticated user can now connect.
- Paid plan is now checked per-tool: makeRegister takes isPaid + requiresPaid; buildServer exposes `tool` (open) and `paidTool` (Pro-only). Free users calling a Pro tool get a non-fatal upgrade prompt instead of a hard connect failure.
- Gated tools (Pro-only, the cost drivers): search_images, add_album_images, create_slideshow. Open to all: verify_connection, list_albums, create_album, get_album_pictures, create_script, welcome, get_tutorial, set_intro_preference.

## 2026-06-17 — Scheduled TikTok posts (pick date/time per video)
- Files changed: backend/src/lib/tiktok-publish.js (new), backend/src/lib/scheduler.js (new), backend/src/routes/scheduled-posts.js (new), backend/src/routes/tiktok.js, backend/src/index.js, vercel.json, frontend/src/pages/dashboard/ScheduledPostsPage.jsx (new), frontend/src/components/dashboard/CreateScheduleModal.jsx (new), frontend/src/App.jsx, frontend/src/components/dashboard/Sidebar.jsx, frontend/styles.css
- New feature: users schedule slideshows to auto-post to TikTok at an explicit date+time each. New "Scheduled Posts" page lists upcoming/past posts with status badges; "Create schedule" modal multi-selects slideshows and sets a datetime-local + caption per video.
- DB: new `public.scheduled_posts` table (id, user_id→user, slideshow_id→slideshows ON DELETE CASCADE, caption, scheduled_at, status check[pending/posting/posted/failed], tiktok_publish_id, error, posted_at). Indexed on (status, scheduled_at) for the poller. RLS enabled (no policies) — backend uses service-role pool which bypasses it.
- Refactor: extracted the TikTok publish core (refreshAccessToken, pollPublishStatus, publishSlideshowToTikTok, PublishError) out of routes/tiktok.js into lib/tiktok-publish.js so both POST /api/tiktok/publish and the cron worker share one code path. tiktok.js /publish is now a thin wrapper.
- Scheduler: in-process poll in lib/scheduler.js, started after app.listen. Every 60s (SCHEDULER_POLL_MS) it atomically claims due rows (UPDATE pending→posting … FOR UPDATE SKIP LOCKED, batch 5) and posts each, marking posted/failed. SCHEDULER_DISABLED=1 to turn off on extra replicas. ~1min posting precision.
- API: GET/POST/PATCH/DELETE /api/scheduled-posts (POST gated to paid via isPaidUser; PATCH/DELETE only act on pending/failed). vercel.json rewrites added for same-origin reach.
- Note: a dormant `public.autopilots` table (schedule_cron/next_run_at) from an earlier recurring-cron attempt was left untouched — different model.
- Verified: frontend `npm run build` OK; backend node --check OK on all changed files. End-to-end posting needs the user's connected TikTok + a scheduled time to elapse.

## 2026-06-17 — Scheduled posts: draft vs public choice + auto-add music
- Files changed: backend/src/lib/tiktok-publish.js, backend/src/routes/tiktok.js, backend/src/routes/scheduled-posts.js, backend/src/lib/scheduler.js, frontend/src/components/dashboard/CreateScheduleModal.jsx, frontend/src/pages/dashboard/ScheduledPostsPage.jsx, frontend/styles.css
- DB: added `privacy text not null default 'draft' check (privacy in ('draft','public'))` to public.scheduled_posts.
- publishSlideshowToTikTok now takes `privacy`: 'draft' = MEDIA_UPLOAD + SELF_ONLY (TikTok inbox, unchanged default); 'public' = DIRECT_POST + PUBLIC_TO_EVERYONE + auto_add_music:true (TikTok auto-picks a song). Public path first calls creator_info/query and, if PUBLIC_TO_EVERYONE isn't in privacy_level_options (i.e. app not audited), throws PublishError code 'public_not_allowed' with a clear message instead of silently drafting.
- Router stores/returns privacy per post; scheduler selects + passes it; manual /api/tiktok/publish accepts optional privacy (defaults draft, so existing manual flow unchanged).
- Modal: per-batch "Send to drafts" / "Post to public" toggle with a hint (inbox vs live+music, audit caveat, Music Usage Confirmation). List rows show "· Draft/Public" next to the time.
- HARD DEPENDENCY: public/direct posting only works once the TikTok app passes TikTok's Content Posting API audit. Until then, public posts fail with 'public_not_allowed'; drafts work today.
- Verified: frontend build OK; backend node --check OK.

## 2026-06-17 — Manual "Post to TikTok" gets the draft/public toggle
- Files changed: frontend/src/components/dashboard/PostToTikTokModal.jsx
- Added the same Send-to-drafts / Post-to-public toggle (reusing .schedule-toggle styles) to the manual post modal; passes `privacy` to POST /api/tiktok/publish (backend already supported it). Success screen now says "Posted to your profile" (public) vs "Sent to your TikTok drafts" (draft). Frontend-only; no backend change.
- Verified: frontend build OK.

## 2026-06-23 — Analytics dashboard (phase 1)
- Files changed: backend/src/lib/snapshot.js (new), backend/src/routes/analytics.js (new), backend/src/index.js, vercel.json, frontend/src/pages/dashboard/DashboardPage.jsx, frontend/styles.css, docs/analytics-dashboard-plan.md (new)
- Turned the dashboard into an analytics view. TikTok's API only returns current cumulative numbers, so added two Supabase tables (tiktok_stat_snapshots, tiktok_video_snapshots) + a daily in-process snapshot job (mirrors the scheduled-posts setInterval pattern; idempotent upserts keyed on captured_on, paginates video/list, refreshes covers which expire ~6 days). New /api/analytics router: /overview (trend series + KPI deltas vs period start), /posts (sortable per-post), /recent-posts (10 most recent). Frontend: kept Quick actions; added 7/30/90/all-time selector, KPI delta row, hand-rolled SVG trend chart (no new dep), screenshot-style recent-posts grid (cards link to TikTok share_url), and sortable top-posts table.

## 2026-06-23 — Analytics chart: instant fallback from post dates
- Files changed: backend/src/routes/analytics.js, frontend/src/pages/dashboard/DashboardPage.jsx
- The trend chart needed 2+ daily snapshots, so it was blank on day one. Added a post_series to /overview: cumulative views/likes bucketed by each post's create_time (from the latest video snapshot), range-aware. Frontend TrendChart falls back to this estimated series when <2 daily snapshots exist (views/likes only; followers still waits), labeled "Estimated from post dates". Real daily series takes over automatically once 2+ days accrue.

## 2026-06-23 — Trend chart Y-axis labels
- Files changed: frontend/src/pages/dashboard/DashboardPage.jsx, frontend/styles.css
- Added Y-axis value labels (highest / middle / lowest for the timeframe) in a left gutter, plus faint horizontal gridlines at those values, so the magnitude of the trend is readable.

## 2026-06-23 — Engraved timeframe label on trend chart
- Files changed: frontend/src/pages/dashboard/DashboardPage.jsx, frontend/styles.css
- Overlaid the active timeframe (e.g. "30 DAYS", "ALL-TIME") as a faint engraved watermark in the chart's top-right so it's clear the graph reflects the selected range.

## 2026-06-23 — Timeframe buttons moved into the graph
- Files changed: frontend/src/pages/dashboard/DashboardPage.jsx, frontend/styles.css
- Moved the 7/30/90/all-time segmented control from above the Performance section into the bottom-right corner of the chart (overlaid on the plot, with a translucent backdrop). Buttons also render in the empty/"trends build up" state so range is always switchable. Replaced the earlier engraved timeframe watermark.

## 2026-06-23 — Trend chart hover tooltip
- Files changed: frontend/src/pages/dashboard/DashboardPage.jsx, frontend/styles.css
- Added an interactive hover overlay on the trend chart: tracks the mouse, snaps to the nearest data point, draws a vertical cursor line + dot, and shows a tooltip with the metric value and full date. Tooltip flips left near the right edge to avoid clipping. Overlay sits below the corner timeframe buttons so they stay clickable.

## 2026-06-23 — SEO P0 fixes (meta/OG/JSON-LD, robots.txt, sitemap.xml)
- Files changed: frontend/index.html, frontend/public/robots.txt (new), frontend/public/sitemap.xml (new), frontend/public/slidr-logo.png (renamed from "slidr logo.png")
- Audit found slidr.cloud serving an empty SPA shell to crawlers, with no real robots.txt/sitemap.xml (catch-all rewrite returned index.html for every path), no meta description, zero OG/Twitter tags, no structured data.
- Added meta description, canonical, Open Graph + Twitter Card tags, and SoftwareApplication JSON-LD to index.html head. Added static robots.txt (with Sitemap directive) and sitemap.xml in public/ — Vercel serves filesystem static files before the SPA catch-all rewrite, so /robots.txt and /sitemap.xml now resolve correctly. Renamed favicon to remove the space in its filename so favicon + og:image have clean URLs.
- Build verified; static files present in dist/, SEO tags present in dist/index.html.
- Remaining (larger follow-up): full prerendering of landing-page body content (raw HTML still JS-rendered), security headers in vercel.json, llms.txt, Core Web Vitals re-check.

## 2026-06-23 — SEO P1 (security headers + llms.txt)
- Files changed: vercel.json, frontend/public/llms.txt (new)
- Added security headers via vercel.json headers block: HSTS with includeSubDomains, X-Frame-Options SAMEORIGIN, X-Content-Type-Options nosniff, Referrer-Policy strict-origin-when-cross-origin, Permissions-Policy locking camera/mic/geo.
- Added Content-Security-Policy in REPORT-ONLY mode (not enforced) so violations are logged without risking breakage on the SPA (Google Fonts, inline styles, same-origin /api). Promote to enforcing Content-Security-Policy after observing no legitimate violations.
- Added llms.txt for AI search/GEO describing Slidr's features and MCP integration.
- Build verified; llms.txt present in dist/.

## 2026-06-23 — SEO: prerender marketing pages (vite-react-ssg)
- Files changed: frontend/package.json, frontend/package-lock.json, frontend/vite.config.js, frontend/src/main.jsx, frontend/src/App.jsx, frontend/src/pages/dashboard/DashboardRoot.jsx (new), frontend/scripts/make-spa-shell.mjs (new), vercel.json, .claude/launch.json
- Problem: SPA shipped an empty HTML shell to crawlers (Home content was JS-only). Biggest remaining SEO blocker.
- Added vite-react-ssg@0.9.0 static generation. Converted App.jsx to a data-router routes array; marketing routes (/, /privacy, /terms, /mcp) render eagerly and are prerendered to static HTML; all auth/dashboard routes are lazy() so their browser-only modules never load during the Node prerender pass. main.jsx now exports createRoot = ViteReactSSG({routes}). vite.config ssgOptions.includedRoutes whitelists the 4 marketing paths (child paths arrive relative, e.g. "privacy"). Build script -> "vite-react-ssg build && node scripts/make-spa-shell.mjs".
- make-spa-shell.mjs emits dist/200.html = index.html with an emptied #root (keeps asset/script + meta). vercel.json catch-all rewrite now points at /200.html instead of /index.html, so / and marketing pages serve their prerendered HTML (filesystem) while app routes (/dashboard, /login, ...) fall back to a clean empty shell — avoids a landing-page flash + hydration mismatch on deep-link/refresh.
- Verified: homepage prerenders 783 visible words (h1, features, FAQ, pricing) with meta/OG/JSON-LD intact; 4 marketing HTML files generated; clean hydration in vite preview (no console warnings/errors); client-side nav into lazy /login works; 200.html shell = 5 words, scripts + meta preserved.

## 2026-06-23 — Fix: cleanUrls so prerendered marketing pages resolve
- Files changed: vercel.json
- After prerender deploy, / served the prerendered Home (783 words) and /dashboard correctly fell back to the 200.html shell, but /privacy, /terms, /mcp served the shell too: the catch-all rewrite intercepted them before Vercel resolved privacy.html/terms.html/mcp.html.
- Added "cleanUrls": true so Vercel serves the prerendered .html files at their extensionless paths as filesystem routes (priority over the catch-all rewrite). /dashboard etc. still fall through to /200.html.

## 2026-06-23 — Fix: SPA fallback path under cleanUrls (app routes 404)
- Files changed: vercel.json
- After enabling cleanUrls, /dashboard and /login returned 404: the catch-all rewrite destination "/200.html" no longer resolves because cleanUrls makes /200 the canonical path (a direct GET /200.html still works, but it fails as a rewrite target).
- Changed catch-all destination "/200.html" -> "/200". Marketing pages still resolve via filesystem; app routes fall back to the 200 shell.

## 2026-06-24 — Fix SEO head not updating on client soft navigation
- Files changed: frontend/src/components/SeoHead.jsx
- vite-react-ssg 0.9 wraps react-helmet-async, which does not reliably reconcile
  the prerendered <head> on client-side <Link> navigation, leaving document.title,
  canonical, og:* and JSON-LD stale. Added a browser-only useEffect (syncHead) that
  imperatively upserts title/canonical/description/og/twitter/JSON-LD on every route
  change. useEffect never runs during the Node prerender, so static per-route head
  output is unchanged (audited dist/*.html: per-page <title data-rh> + canonical intact).
- Verified via vite preview: /blog -> /blog/how-many-photos updates title, canonical,
  desc, og:url, JSON-LD; back to /blog removes JSON-LD; no duplicate tags accumulate.
