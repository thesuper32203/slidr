# Graph Report - slidr  (2026-06-16)

## Corpus Check
- 84 files · ~84,889 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 502 nodes · 622 edges · 51 communities detected
- Extraction: 88% EXTRACTED · 12% INFERRED · 0% AMBIGUOUS · INFERRED: 74 edges (avg confidence: 0.84)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `dfdbd4d9`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- [[_COMMUNITY_Community 0|Community 0]]
- [[_COMMUNITY_Community 1|Community 1]]
- [[_COMMUNITY_Community 2|Community 2]]
- [[_COMMUNITY_Community 3|Community 3]]
- [[_COMMUNITY_Community 4|Community 4]]
- [[_COMMUNITY_Community 5|Community 5]]
- [[_COMMUNITY_Community 6|Community 6]]
- [[_COMMUNITY_Community 7|Community 7]]
- [[_COMMUNITY_Community 8|Community 8]]
- [[_COMMUNITY_Community 9|Community 9]]
- [[_COMMUNITY_Community 10|Community 10]]
- [[_COMMUNITY_Community 11|Community 11]]
- [[_COMMUNITY_Community 12|Community 12]]
- [[_COMMUNITY_Community 13|Community 13]]
- [[_COMMUNITY_Community 14|Community 14]]
- [[_COMMUNITY_Community 15|Community 15]]
- [[_COMMUNITY_Community 16|Community 16]]
- [[_COMMUNITY_Community 17|Community 17]]
- [[_COMMUNITY_Community 18|Community 18]]
- [[_COMMUNITY_Community 19|Community 19]]
- [[_COMMUNITY_Community 20|Community 20]]
- [[_COMMUNITY_Community 21|Community 21]]
- [[_COMMUNITY_Community 22|Community 22]]
- [[_COMMUNITY_Community 23|Community 23]]
- [[_COMMUNITY_Community 24|Community 24]]
- [[_COMMUNITY_Community 25|Community 25]]
- [[_COMMUNITY_Community 26|Community 26]]
- [[_COMMUNITY_Community 27|Community 27]]
- [[_COMMUNITY_Community 28|Community 28]]
- [[_COMMUNITY_Community 29|Community 29]]
- [[_COMMUNITY_Community 30|Community 30]]
- [[_COMMUNITY_Community 31|Community 31]]
- [[_COMMUNITY_Community 32|Community 32]]
- [[_COMMUNITY_Community 33|Community 33]]
- [[_COMMUNITY_Community 34|Community 34]]
- [[_COMMUNITY_Community 35|Community 35]]
- [[_COMMUNITY_Community 36|Community 36]]
- [[_COMMUNITY_Community 37|Community 37]]
- [[_COMMUNITY_Community 38|Community 38]]
- [[_COMMUNITY_Community 39|Community 39]]
- [[_COMMUNITY_Community 40|Community 40]]
- [[_COMMUNITY_Community 41|Community 41]]
- [[_COMMUNITY_Community 42|Community 42]]
- [[_COMMUNITY_Community 43|Community 43]]
- [[_COMMUNITY_Community 44|Community 44]]
- [[_COMMUNITY_Community 47|Community 47]]
- [[_COMMUNITY_Community 49|Community 49]]
- [[_COMMUNITY_Community 67|Community 67]]
- [[_COMMUNITY_Community 78|Community 78]]
- [[_COMMUNITY_Community 79|Community 79]]
- [[_COMMUNITY_Community 80|Community 80]]

## God Nodes (most connected - your core abstractions)
1. `getSessionUser()` - 24 edges
2. `readJson()` - 19 edges
3. `signView()` - 16 edges
4. `storageReady()` - 13 edges
5. `bucket()` - 13 edges
6. `getApiKeyUser()` - 13 edges
7. `handler` - 10 edges
8. `Free-User Limits` - 10 edges
9. `_run()` - 8 edges
10. `api/mcp.js` - 8 edges

## Surprising Connections (you probably didn't know these)
- `Hero Start free CTA` --references--> `CTA entry points (Navbar/Hero/CTAStrip/Pricing/Footer)`  [INFERRED]
  frontend/src/components/Hero.jsx → docs/onboarding-flow-spec.md
- `CTAStrip Start free CTA` --references--> `CTA entry points (Navbar/Hero/CTAStrip/Pricing/Footer)`  [INFERRED]
  frontend/src/components/CTAStrip.jsx → docs/onboarding-flow-spec.md
- `Pricing tier Get started CTAs` --references--> `CTA entry points (Navbar/Hero/CTAStrip/Pricing/Footer)`  [INFERRED]
  frontend/src/components/Pricing.jsx → docs/onboarding-flow-spec.md
- `Navbar Get started CTA` --references--> `CTA entry points (Navbar/Hero/CTAStrip/Pricing/Footer)`  [INFERRED]
  frontend/src/components/Navbar.jsx → docs/onboarding-flow-spec.md
- `Footer Start free link` --references--> `CTA entry points (Navbar/Hero/CTAStrip/Pricing/Footer)`  [INFERRED]
  frontend/src/components/Footer.jsx → docs/onboarding-flow-spec.md

## Hyperedges (group relationships)
- **Security handoff docs (issue + rationale + target file)** — handoff_adminAllowlistDisclosure, handoff_hmacTimingCompare, handoff_ssrfAddAlbumImages [INFERRED 0.85]
- **Script page edit/delete CRUD across admin + user + backend** — admin_patchScriptTemplatePage, scriptdetail_pageEditDelete, admin_scriptsTable [INFERRED 0.75]
- **Centered modal overlay UI pattern** — adminpage_centeredModals, scriptdetail_centeredModals, createslideshow_component [INFERRED 0.75]

## Communities (81 total, 32 thin omitted)

### Community 0 - "Community 0"
Cohesion: 0.13
Nodes (18): handler(), handler(), handler(), better-auth Session/OAuth, handler(), handler(), requireAdmin(), getSessionUser() (+10 more)

### Community 1 - "Community 1"
Cohesion: 0.07
Nodes (32): Better Auth Session Checker, Cloud Run Pinterest Scraper Service, MCP OAuth 2.1 Authorization Server, Promise.allSettled Parallel Render Pattern, Vercel Hobby 12-Function Cap, api/dev-login.js, api/_lib/auth.js, api/mcp.js (+24 more)

### Community 2 - "Community 2"
Cohesion: 0.07
Nodes (12): AlbumDetailPage(), prefetchAlbumDetail(), CollectionsPage(), prefetchAlbums(), DashboardLayout(), prefetchScripts(), ScriptsPage(), prefetchBilling() (+4 more)

### Community 3 - "Community 3"
Cohesion: 0.09
Nodes (23): Route /dashboard/collections, Route /login, Navbar session/sign-out, Onboarding Page (6-step), QUESTIONS config (5 steps), Onboarding Start button -> /login, TikTok OAuth 2.0 Flow, backend/src/routes/slideshows.js (+15 more)

### Community 4 - "Community 4"
Cohesion: 0.08
Nodes (23): BaseHTTPMiddleware, BaseModel, add_album_images(), BearerAuthMiddleware, create_album(), get_album_pictures(), list_albums(), List all your slidr albums (image collections).      Returns each album's name (+15 more)

### Community 5 - "Community 5"
Cohesion: 0.09
Nodes (23): Free-Tier Caps (5 albums, 10 images, 3 scripts), Railway Express Backend Convention, Supabase Storage (slidr-media bucket), api/_lib/db.js, api/_lib/storage.js, backend/src/routes/albums.js, backend/src/routes/images.js, backend/src/index.js (+15 more)

### Community 6 - "Community 6"
Cohesion: 0.09
Nodes (26): _lib.pinterest module, Script page title + subtitle feature, ScriptCollectionDetailPage component, api client (frontend), saveEdit handler, saveScript handler, startEdit (split content), title/subtitle blank-line join convention (+18 more)

### Community 7 - "Community 7"
Cohesion: 0.14
Nodes (10): handler(), handler(), handler(), getApiKeyUser(), readJson(), handler(), handler(), handler() (+2 more)

### Community 8 - "Community 8"
Cohesion: 0.31
Nodes (5): _connect(), get_user(), get_user_id(), handler, BaseHTTPRequestHandler

### Community 9 - "Community 9"
Cohesion: 0.22
Nodes (8): emit(), logError(), logInfo(), deleteTikTokImages(), uploadTikTokImage(), signMediaToken(), pollPublishStatus(), sleep()

### Community 10 - "Community 10"
Cohesion: 0.21
Nodes (12): DELETE /script-templates/:id/pages/:pageId, PATCH /script-templates/:id/pages/:pageId, POST /script-templates/:id/pages, public.scripts table (shared), Centered modal overlay pattern (admin), AdminPage component, Title/subtitle blank-line content encoding, Centered modal overlay pattern (user script page) (+4 more)

### Community 11 - "Community 11"
Cohesion: 0.27
Nodes (6): bufferBody(), buildServer(), handler(), hasActivePaidPlan(), makeRegister(), userIdFromToken()

### Community 12 - "Community 12"
Cohesion: 0.39
Nodes (6): planForPriceId(), stripe(), stripeReady(), ensureCustomer(), handleStripeWebhook(), upsertFromSubscription()

### Community 13 - "Community 13"
Cohesion: 0.42
Nodes (8): add_image(), create_album(), get_album(), get_images(), get_user(), list_albums(), _run(), user_id_for_token()

### Community 14 - "Community 14"
Cohesion: 0.31
Nodes (9): MCP OAuth Login Resume Flow, Dev Login API Handler, isLocalHost Gate, next Param Same-Origin Redirect, Login Page Component, Dev Login Button (local-only), handleGoogle Sign-In Handler, oauthResume MCP Flow Resume (+1 more)

### Community 15 - "Community 15"
Cohesion: 0.25
Nodes (9): CreateSlideshowPage wizard, skipScript / no-script flow, Constant-time HMAC token compare, Why remote HMAC timing attack is not practical, SSRF in add_album_images, assertPublicHttpsUrl / isBlockedIp guard, Optional-script slide build (caption-free), POST /slideshows (build slideshow) (+1 more)

### Community 16 - "Community 16"
Cohesion: 0.39
Nodes (8): Route /onboarding, App Router (Routes), CTAStrip Start free CTA, Footer Start free link, Hero Start free CTA, Navbar Get started CTA, Pricing tier Get started CTAs, CTA entry points (Navbar/Hero/CTAStrip/Pricing/Footer)

### Community 31 - "Community 31"
Cohesion: 0.5
Nodes (4): adminRouter (admin templates API), requireAdmin middleware mount, Admin allowlist disclosure in 403, Why allowlist disclosure is Low not a vuln

### Community 49 - "Community 49"
Cohesion: 0.67
Nodes (3): docs/onboarding-flow-spec.md, Onboarding Flow Spec (Draft), Onboarding Flow Spec v2 (6-page Founder Flow)

## Ambiguous Edges - Review These
- `slideshowsRouter` → `Script page edit/delete with renumbering`  [AMBIGUOUS]
  frontend/src/pages/dashboard/ScriptCollectionDetailPage.jsx · relation: conceptually_related_to

## Knowledge Gaps
- **63 isolated node(s):** `BaseHTTPRequestHandler`, `BaseModel`, `BaseHTTPMiddleware`, `Verify that your slidr credentials are working.      Returns the email or name`, `List all your slidr albums (image collections).      Returns each album's name` (+58 more)
  These have ≤1 connection - possible missing edges or undocumented components.
- **32 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **What is the exact relationship between `slideshowsRouter` and `Script page edit/delete with renumbering`?**
  _Edge tagged AMBIGUOUS (relation: conceptually_related_to) - confidence is low._
- **Why does `getSessionUser()` connect `Community 0` to `Community 9`, `Community 12`, `Community 7`?**
  _High betweenness centrality (0.021) - this node is a cross-community bridge._
- **Why does `signView()` connect `Community 0` to `Community 9`, `Community 11`, `Community 7`?**
  _High betweenness centrality (0.011) - this node is a cross-community bridge._
- **Are the 6 inferred relationships involving `getSessionUser()` (e.g. with `handler()` and `handler()`) actually correct?**
  _`getSessionUser()` has 6 INFERRED edges - model-reasoned connections that need verification._
- **Are the 8 inferred relationships involving `readJson()` (e.g. with `handler()` and `handler()`) actually correct?**
  _`readJson()` has 8 INFERRED edges - model-reasoned connections that need verification._
- **Are the 3 inferred relationships involving `storageReady()` (e.g. with `handler()` and `handler()`) actually correct?**
  _`storageReady()` has 3 INFERRED edges - model-reasoned connections that need verification._
- **Are the 3 inferred relationships involving `bucket()` (e.g. with `handler()` and `handler()`) actually correct?**
  _`bucket()` has 3 INFERRED edges - model-reasoned connections that need verification._