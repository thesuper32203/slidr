# Progress Log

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
