# Slidr — User Dashboard & App Roadmap

> Planning document only. No app code is written by this doc.
> Date: 2026-06-07 · Status: Proposed

## 1. Context & current state

- **Frontend:** React 18 + Vite SPA, `react-router-dom` v6, deployed on Vercel.
- **Auth:** Better Auth with **Google OAuth only** (`src/lib/auth-client.js`), serverless handler under `/api/auth/*`.
- **DB:** Supabase Postgres (project `bxwhpuekacromnzhqrzt`). Existing tables are Better-Auth-managed only: `user`, `session`, `account`, `verification`.
- **Existing dashboard:** `src/pages/Dashboard.jsx` is a placeholder (shows email + sign out), guarded by `ProtectedRoute`.
- **Backend engine:** Slidr builds its **own** slideshow pipeline (Pinterest image search + slide rendering + TikTok posting) — **no dependency on Vyral or any paid third-party studio**. See §7a.

### ⚠️ Critical architecture note: auth ≠ Supabase Auth
Sessions are issued by **Better Auth**, not Supabase Auth, so `auth.uid()` is **not** available inside Postgres. Therefore:
- Ownership is enforced in the **API layer** (Vercel serverless functions) by reading the Better Auth session and filtering `WHERE user_id = <session.user.id>`.
- RLS stays enabled as **defense-in-depth**: deny-all to `anon`; all access goes through serverless functions using the service-role key.
- The browser never talks to Supabase directly — only to `/api/*`.

---

## 1a. Component architecture (who does what)

Three components share one Supabase database. **The MCP server is the engine; the website is a viewer.**

```
┌────────────────┐   API-key (Bearer sk_)   ┌──────────────────────────┐
│  slidr MCP     │ ───────────────────────▶ │  slidr Action API        │
│  server        │   writes via /api/v1     │  /api/v1/*  (own Vyral)   │
│ (own Vyral)    │                          │  → Pinterest scraper      │
│ does ALL work: │                          │  → render slides          │
│ search, build, │                          │  → publish TikTok         │
│ post, autopilot│                          │  → writes Supabase        │
└────────────────┘                          └────────────┬─────────────┘
                                                          │ writes
                                              ┌───────────▼───────────┐
┌────────────────┐   session cookie          │      Supabase DB       │
│   Website      │ ───────────────────────▶  │  + Storage (slidr-media)│
│ (this app)     │   reads via GET /api/*    └───────────▲───────────┘
│ VIEWER + auth  │ ◀──────────────────────────────────── │ reads
│ + TikTok OAuth │   display only                        │
└────────────────┘                                       │
```

- **MCP server** (separate build, own "Vyral") — the only writer of content. Holds the user's API key, calls `/api/v1/*` to run searches, build slideshows, post to TikTok, manage autopilots. **All content actions originate here, not the website.**
- **Website** (this repo) — a **read-only viewer** of the user's data, plus the few things that *must* live in a browser: Google auth/sign-out (built) and the **TikTok connect OAuth redirect**. It does **not** create/edit collections, run searches, or build slideshows.
- **Action API vs Read API** — the same backend exposes two seams: `/api/v1/*` (API-key, used by the MCP, does the work) and `/api/*` GET (session cookie, used by the website to display). This is the one access layer; the service-role key stays server-only in both.

---

## 2. Information architecture

```
/dashboard                         → redirects to /dashboard/collections
  ├─ /collections                  Picture Collections (grid of collections)
  │    └─ /:collectionId           Albums inside a collection (one album per search query)
  │         └─ /albums/:albumId     Images in an album (results of a search query)
  ├─ /slideshows                   Slideshows (grid; each = one prompt)
  │    └─ /:slideshowId            Slides used for that prompt
  ├─ /settings                     Plan, sign out, TikTok connection, link to Developer
  └─ /developer                    Slidr's own API: endpoint docs + API key create/revoke (keys feed the MCP)
```

> Every content view below is **read-only** — the data is produced by the MCP server. The website never creates or edits collections/albums/slideshows; it renders what the engine wrote.

Terminology lock-in (from the spec):
- **Collection** = top-level bucket of pictures the user organizes.
- **Album** = a set of relevant pictures from **one search query**, lives inside a Collection.
- **Image** = a single picture inside an Album.
- **Slideshow** = the artifact the user generated for **one prompt** (the spec called this an "album" in the Slideshows tab — modeled as `slideshow`).
- **Slide** = one rendered slide used in a Slideshow.

---

## 3. Data model (new `public` tables)

All tables: `id uuid pk default gen_random_uuid()`, `user_id text not null references "user"(id) on delete cascade`, `created_at timestamptz default now()`, `updated_at timestamptz default now()`. RLS enabled, no anon policies.

| Table | Key columns | Notes |
|---|---|---|
| `collections` | `name`, `cover_image_url` | Top-level picture bucket. |
| `albums` | `collection_id fk`, `name`, `search_query`, `cover_image_url` | One per search query. |
| `images` | `album_id fk`, `source_url`, `storage_path`, `width`, `height`, `position` | Picture in an album. |
| `slideshows` | `prompt`, `name`, `status` (`draft`/`ready`/`published`), `thumbnail_url` | One per prompt. |
| `slides` | `slideshow_id fk`, `image_url`, `caption`, `position` | One slide. |
| `subscriptions` | `plan` (`free`/`pro`/`...`), `status`, `current_period_end`, `provider`, `provider_customer_id` | Drives "current plan" in Settings. One active row per user. |
| `api_keys` | `name`, `prefix`, `key_hash`, `last_used_at`, `revoked_at` | Developer page. Store only a hash; show full key once on creation. |
| `tiktok_connections` | `open_id`, `username`, `access_token_enc`, `refresh_token_enc`, `expires_at`, `scope` | Encrypted tokens; one per user. |
| `autopilots` | `slideshow_id fk` (nullable), `schedule_cron`, `status` (`active`/`paused`), `last_run_at`, `next_run_at` | Automated TikTok posting config. |
| `pinterest_cache` | `query_norm` (unique), `results jsonb`, `fetched_at` | Scrape cache (not user-scoped); TTL'd to avoid re-hitting Pinterest. |

Indexes on every `user_id` and each `*_id` foreign key. Add `position` indexes for ordered reads.

> Storage: original/rendered images go in a Supabase Storage bucket (`slidr-media`), private, served via signed URLs from the API. `images.storage_path` / `slides.image_url` reference it.

---

## 4. API layer (Vercel serverless, `/api/*`)

Three seams, split by **who calls them**:

**A. Action API — `/api/v1/*` (consumed by the MCP server; API-key auth `Authorization: Bearer sk_`)**
This is the engine surface. Every content write happens here, never from the website.
- `POST /api/v1/collections`, `POST /api/v1/collections/:id/albums`
- `POST /api/v1/albums/:id/search` — run the Pinterest scraper, ingest results into the album.
- `POST /api/v1/slideshows` — build a slideshow from a prompt (search → render slides).
- `GET /api/v1/slideshows/:id` — build status + slide URLs.
- `POST /api/v1/slideshows/:id/publish` — post to TikTok.
- `GET/POST/PATCH /api/v1/autopilots` — automated posting config.
- Rate-limited per key; `api_keys.last_used_at` updated on each call. Every query scoped to the key's `user_id`.

**B. Read API — `GET /api/*` (consumed by the website; session-cookie auth via Better Auth)**
Display only. No mutations.
- `GET /api/collections`, `GET /api/collections/:id` (with albums), `GET /api/albums/:id` (with images)
- `GET /api/slideshows`, `GET /api/slideshows/:id` (with slides)
- `GET /api/subscription` — current plan for the Settings badge.
- `GET /api/api-keys` — list key metadata (prefix, last used); never the secret.
- `GET /api/tiktok` — connection status (username / not connected).
- `GET /api/autopilots` — show automation status read-only.

**C. Website-only actions — session-cookie auth** (the few writes that must run in a browser)
- `GET /api/tiktok/connect` (start OAuth) · `GET /api/tiktok/callback` · `DELETE /api/tiktok`
- `POST/DELETE /api/api-keys` — mint/revoke the key the MCP uses. *(Chicken-and-egg: the MCP authenticates with an API key, but creating one requires a browser session — so key creation must live on the website. See §9.5.)*
- `GET/POST /api/albums` — list + create albums. **Revision (2026-06-07):** albums are now **top-level** (user-owned; `albums.collection_id` is nullable) and the **website owns album creation** from the Collections page. Users create albums in the UI; the MCP still populates each album's images. Shared server helpers live in `api/_lib/{auth,db}.js` (`getSessionUser` validates the Better Auth session, `pool` is the pg connection that bypasses RLS server-side).

Shared helpers: `getSession(req)` (session seam) and `getApiKey(req)` (action seam) → 401 if absent; both filter every query by `user_id`. Service-role key server-side only.

---

## 5. Frontend structure

```
src/pages/dashboard/
  DashboardLayout.jsx      sidebar nav + <Outlet/>; wraps all dashboard routes
  CollectionsPage.jsx
  CollectionDetailPage.jsx   (albums)
  AlbumDetailPage.jsx        (images grid)
  SlideshowsPage.jsx
  SlideshowDetailPage.jsx    (slides)
  SettingsPage.jsx
  DeveloperPage.jsx
src/components/dashboard/
  Sidebar.jsx, PlanBadge.jsx, TikTokConnectCard.jsx, ApiKeyTable.jsx, ImageGrid.jsx, EmptyState.jsx
src/lib/
  api.js                  thin fetch wrapper for /api/* (credentials: 'include')
```
- Replace the single `/dashboard` route in `src/App.jsx` with a nested route tree under `DashboardLayout` (all behind `ProtectedRoute`).
- `api.js` mostly does **GET** (read-only viewer) plus the few website writes: TikTok connect/disconnect and API-key mint/revoke. All content (collections, slideshows) is read-only — no create/edit forms.
- Data fetching: start with the `api.js` wrapper + `useEffect`; consider TanStack Query if caching/invalidation gets noisy (defer). Content can feel "live" via polling or Supabase Realtime later, since the MCP writes out-of-band.

---

## 6. Settings page (per spec)

- **Sign out** — reuse existing `signOut()` flow.
- **Current plan** — `GET /api/subscription` → `PlanBadge` (plan name, status, renewal date, upgrade CTA).
- **Developer link** — routes to `/dashboard/developer`.
- **Connection section** — `TikTokConnectCard`: shows connected TikTok username or a "Connect TikTok" button (kicks off `/api/tiktok/connect`). This OAuth redirect is the website's one content-side write; **autopilot/automation config itself is driven by the MCP** — the website only *displays* automation status (`GET /api/autopilots`).

---

## 7a. Slidr Engine (own Vyral replacement)

Slidr owns every step end-to-end. Three services, each behind an internal interface so pieces can evolve independently:

**1. Image search — existing Pinterest scraper service (external)**
- The scraper **already exists** and runs as its **own deployed HTTP service**. It owns its proxy pool + rotation; slidr sends a query and receives image candidates (url, dimensions, source pin). slidr stores **no** proxy config.
- slidr integration is a thin client: `searchProvider.search(query) → candidates`, calling the scraper's HTTP endpoint with an auth token. Config = `PINTEREST_SCRAPER_URL` + `PINTEREST_SCRAPER_TOKEN` env vars (server-side only, never the browser).
- slidr adds a **scrape cache** in front of the call (table `pinterest_cache`, normalized query → results + `fetched_at`, TTL) to cut load on the scraper and keep Album searches fast/cheap.
- On select, images are copied into Supabase Storage (`slidr-media`) so the app never hot-links Pinterest at post time; `images.source_url` keeps the origin pin for attribution.
- Migration path: an official Pinterest API approval is pending; keep `searchProvider` as the seam so swapping the scraper for the official API is a one-file change with no schema impact.

**2. Slide rendering — pluggable (engine TBD, see §9.2)**
- Input: an ordered set of images + caption/overlay config (from a template). Output: 1080×1350 PNGs written to Storage; rows written to `slides`.
- Define a `renderSlide(template, image, caption) → PNG` interface now; pick server-canvas vs headless-browser vs client-canvas at P4 implementation time.
- Templates (caption position, font, colors, intro slide) modeled as a `templates` table later; v1 can ship one hardcoded template.

**3. Publishing — TikTok (own integration, see §7)**

## 7. TikTok connection & automation

1. **Connect:** OAuth via TikTok Login Kit → store `open_id` + encrypted tokens in `tiktok_connections`.
2. **Automate:** user picks a slideshow + schedule → `autopilots` row. A scheduled job (Vercel Cron) wakes, finds due autopilots, renders/pulls slides, and posts via TikTok Content Posting API.
3. Token refresh handled server-side before each post; surface connection-expired state in Settings.

> Dependency: requires TikTok developer app + approved Content Posting scope. Flag as the longest-lead item.

---

## 8. Phased delivery

Each phase = its own branch (`feat/<phase>`), commit, user test, then merge to `main`.

| Phase | Scope | Depends on |
|---|---|---|
| **P0** | Migrations: create all tables + RLS (deny-anon) + Storage bucket. | — |
| **P1** | **[Website]** Dashboard shell: `DashboardLayout` + sidebar + nested routes + `api.js` + empty states. | — |
| **P2** | **[Website]** Read API (`getSession` + service-role client) + read-only GET endpoints for collections/albums/images/slideshows/slides/subscription. | P0 |
| **P3** | **[Website]** Collections → Albums → Images viewer UI wired to P2 (display only). | P1, P2 |
| **P4** | **[Website]** Slideshows → Slides viewer UI wired to P2 (display only). | P1, P2 |
| **P5** | **[Website]** Settings: subscription read + PlanBadge + sign out + TikTok-status display. | P1, P2 |
| **P6** | **[Website]** Developer page: API docs UI + `api_keys` mint/revoke (`getApiKey` helper) so the user can issue the MCP's key. | P0, P1 |
| **P7** | **[Website]** TikTok connect OAuth (`/api/tiktok/connect` + callback + token storage) in Settings. | P0, P5 |
| **Pe1** | **[Action API / MCP]** `getApiKey` auth + `/api/v1` write endpoints (collections/albums/slideshows) writing to Supabase. | P0, P6 |
| **Pe2** | **[Action API / MCP]** Integrate Pinterest scraper (`searchProvider` client) + `pinterest_cache` + Storage ingestion via `POST /api/v1/albums/:id/search`. | P0, Pe1 |
| **Pe3** | **[Action API / MCP]** `renderSlide` engine (pick render approach) + `POST /api/v1/slideshows`. | Pe2 |
| **Pe4** | **[Action API / MCP]** TikTok publish + `autopilots` + Vercel Cron poster. | P7, Pe3 |
| **Pm** | **[MCP server]** The standalone MCP (separate repo/build) that consumes `/api/v1` — out of this repo's scope; tracked here for sequencing. | Pe1–Pe4 |

Two tracks: **[Website]** (this repo's viewer, P1–P7) can be built top-to-bottom independently; **[Action API / MCP]** (Pe*, the engine the MCP calls) depends only on P0 schema + P6 key auth. They converge once the MCP starts writing data the website displays.

Suggested first implementation target after this plan is approved: **P0 + P1** together (schema + clickable shell with empty states), so the structure is testable before any data exists.

---

## 9. Open decisions

1. **Scraper contract** (before P2e) — confirm the existing scraper's request/response shape (query params, pagination, candidate fields), its auth scheme, and rate/concurrency limits so the `searchProvider` client + `pinterest_cache` TTL are sized correctly. *(Scraper hosting + proxies are solved — external service, self-contained.)*
2. **Slide render engine** (before P4) — server-side canvas (node-canvas / Satori+resvg) vs headless browser (Puppeteer) vs client-side canvas. Deferred per your call; define `renderSlide()` interface now, choose at P4.
3. **Billing provider** (before P5/P6) — Stripe vs RevenueCat vs manual; determines `subscriptions.provider` fields and the upgrade flow.
4. **Token encryption** (before P7) — KMS vs app-level secret for `*_enc` columns.
5. **API-key bootstrap** (before P6/Pe1) — confirmed: key **creation** lives on the website (needs a browser session); the MCP only *consumes* the key. Decide key format (`sk_live_…`), one-vs-many keys per user, and whether the MCP reads it from an env var or a config command.
