# Graph Report - slidr  (2026-06-15)

## Corpus Check
- 87 files · ~71,709 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 437 nodes · 544 edges · 47 communities detected
- Extraction: 89% EXTRACTED · 11% INFERRED · 0% AMBIGUOUS · INFERRED: 59 edges (avg confidence: 0.83)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `5bc0b914`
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
- [[_COMMUNITY_Community 42|Community 42]]
- [[_COMMUNITY_Community 43|Community 43]]
- [[_COMMUNITY_Community 45|Community 45]]
- [[_COMMUNITY_Community 60|Community 60]]
- [[_COMMUNITY_Community 71|Community 71]]
- [[_COMMUNITY_Community 72|Community 72]]
- [[_COMMUNITY_Community 73|Community 73]]

## God Nodes (most connected - your core abstractions)
1. `getSessionUser()` - 24 edges
2. `readJson()` - 19 edges
3. `signView()` - 14 edges
4. `getApiKeyUser()` - 13 edges
5. `storageReady()` - 13 edges
6. `bucket()` - 13 edges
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
- **Railway Migration Wave (Scripts + Albums)** — progress_express_backend_step1, progress_scripts_railway_cutover, progress_albums_express_step1, progress_albums_express_cutover, concept_railway_express_backend [EXTRACTED 0.95]
- **MCP OAuth Setup (Vercel + OAuth Server)** — progress_oauth_provider, progress_mcp_vercel, progress_mcp_wellknown_public, progress_mcp_oauth_login_resume, concept_mcp_oauth [EXTRACTED 0.95]
- **Cloud Run Scraper Evolution** — progress_pinscrape_library, progress_pinterest_scraper_cloudrun, progress_dejavu_font_fix, progress_caption_font_scaling, progress_slideshow_caption_style, concept_cloud_run_scraper [EXTRACTED 0.90]
- **TikTok OAuth Iteration (multi â†’ single account)** — progress_tiktok_oauth_flow, progress_tiktok_multi_account, progress_revert_tiktok_single, concept_tiktok_oauth [EXTRACTED 0.95]
- **Slideshows Feature Set** — progress_slideshows_section, progress_parallel_render, progress_tiktok_preview_overlay, progress_delete_slideshow, file_frontend_slideshowspage, file_frontend_slideshowdetailpage, file_backend_slideshows [EXTRACTED 0.90]
- **Free-Tier Limit Enforcement** — progress_free_user_limits, file_backend_limits, file_frontend_limits, file_frontend_upgrademodal, concept_free_tier_limits [EXTRACTED 0.95]

## Communities (74 total, 32 thin omitted)

### Community 0 - "Community 0"
Cohesion: 0.09
Nodes (23): handler(), handler(), handler(), handler(), handler(), better-auth Session/OAuth, handler(), handler() (+15 more)

### Community 1 - "Community 1"
Cohesion: 0.07
Nodes (11): AlbumDetailPage(), CollectionsPage(), prefetchAlbums(), DashboardLayout(), prefetchScripts(), ScriptsPage(), prefetchBilling(), SettingsPage() (+3 more)

### Community 2 - "Community 2"
Cohesion: 0.07
Nodes (28): Free-Tier Caps (5 albums, 10 images, 3 scripts), Promise.allSettled Parallel Render Pattern, Railway Express Backend Convention, Supabase Storage (slidr-media bucket), api/_lib/db.js, api/_lib/storage.js, api/mcp.js, backend/src/routes/albums.js (+20 more)

### Community 3 - "Community 3"
Cohesion: 0.08
Nodes (23): BaseHTTPMiddleware, BaseModel, add_album_images(), BearerAuthMiddleware, create_album(), get_album_pictures(), list_albums(), List all your slidr albums (image collections).      Returns each album's name (+15 more)

### Community 4 - "Community 4"
Cohesion: 0.13
Nodes (14): TikTok OAuth 2.0 Flow, backend/src/routes/slideshows.js, backend/src/routes/tiktok.js, Make Entire Banner Clickable, P0+P1 Dashboard Schema and Shell, Delete Slideshow from Slideshows Grid, Redesign /mcp Page to Match vyral.farm/mcp, MCP Setup Page + Banner Link (+6 more)

### Community 5 - "Community 5"
Cohesion: 0.15
Nodes (17): Route /dashboard/collections, Route /login, Route /onboarding, App Router (Routes), CTAStrip Start free CTA, Footer Start free link, Hero Start free CTA, Navbar Get started CTA (+9 more)

### Community 6 - "Community 6"
Cohesion: 0.14
Nodes (16): Better Auth Session Checker, MCP OAuth 2.1 Authorization Server, Vercel Hobby 12-Function Cap, api/dev-login.js, api/_lib/auth.js, api/oauth-authorization-server.js, api/oauth-protected-resource.js, backend/src/lib/auth.js (+8 more)

### Community 7 - "Community 7"
Cohesion: 0.2
Nodes (9): getLimitsForUser(), limitResponse(), isActiveStatus(), planForPriceId(), stripe(), stripeReady(), ensureCustomer(), handleStripeWebhook() (+1 more)

### Community 8 - "Community 8"
Cohesion: 0.31
Nodes (5): _connect(), get_user(), get_user_id(), handler, BaseHTTPRequestHandler

### Community 9 - "Community 9"
Cohesion: 0.27
Nodes (6): emit(), logError(), logInfo(), signMediaToken(), pollPublishStatus(), sleep()

### Community 10 - "Community 10"
Cohesion: 0.24
Nodes (11): Cloud Run Pinterest Scraper Service, mcp_server/_lib/pinterest.py, mcp_server/requirements.txt, mcp_server/Dockerfile, mcp_server/server.py, Caption Font Proportional Scaling, DejaVu Font Missing on Cloud Run Image Fix, Serve Public OAuth Protected-Resource Metadata on Cloud Run MCP (+3 more)

### Community 11 - "Community 11"
Cohesion: 0.29
Nodes (5): bufferBody(), buildServer(), handler(), makeRegister(), userIdFromToken()

### Community 12 - "Community 12"
Cohesion: 0.42
Nodes (8): add_image(), create_album(), get_album(), get_images(), get_user(), list_albums(), _run(), user_id_for_token()

### Community 13 - "Community 13"
Cohesion: 0.31
Nodes (9): MCP OAuth Login Resume Flow, Dev Login API Handler, isLocalHost Gate, next Param Same-Origin Redirect, Login Page Component, Dev Login Button (local-only), handleGoogle Sign-In Handler, oauthResume MCP Flow Resume (+1 more)

### Community 45 - "Community 45"
Cohesion: 0.67
Nodes (3): docs/onboarding-flow-spec.md, Onboarding Flow Spec (Draft), Onboarding Flow Spec v2 (6-page Founder Flow)

## Knowledge Gaps
- **49 isolated node(s):** `BaseHTTPRequestHandler`, `BaseModel`, `BaseHTTPMiddleware`, `Verify that your slidr credentials are working.      Returns the email or name`, `List all your slidr albums (image collections).      Returns each album's name` (+44 more)
  These have ≤1 connection - possible missing edges or undocumented components.
- **32 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `getSessionUser()` connect `Community 0` to `Community 9`, `Community 7`?**
  _High betweenness centrality (0.028) - this node is a cross-community bridge._
- **Why does `Onboarding Flow Pages (Build)` connect `Community 5` to `Community 4`?**
  _High betweenness centrality (0.015) - this node is a cross-community bridge._
- **Why does `Slideshows Land in Slideshows Section (not Collections)` connect `Community 4` to `Community 2`, `Community 6`?**
  _High betweenness centrality (0.014) - this node is a cross-community bridge._
- **Are the 6 inferred relationships involving `getSessionUser()` (e.g. with `handler()` and `handler()`) actually correct?**
  _`getSessionUser()` has 6 INFERRED edges - model-reasoned connections that need verification._
- **Are the 8 inferred relationships involving `readJson()` (e.g. with `handler()` and `handler()`) actually correct?**
  _`readJson()` has 8 INFERRED edges - model-reasoned connections that need verification._
- **Are the 4 inferred relationships involving `getApiKeyUser()` (e.g. with `handler()` and `handler()`) actually correct?**
  _`getApiKeyUser()` has 4 INFERRED edges - model-reasoned connections that need verification._
- **Are the 3 inferred relationships involving `storageReady()` (e.g. with `handler()` and `handler()`) actually correct?**
  _`storageReady()` has 3 INFERRED edges - model-reasoned connections that need verification._