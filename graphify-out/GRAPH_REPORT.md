# Graph Report - .  (2026-06-12)

## Corpus Check
- 380 files · ~99,999 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 380 nodes · 442 edges · 49 communities detected
- Extraction: 89% EXTRACTED · 11% INFERRED · 0% AMBIGUOUS · INFERRED: 50 edges (avg confidence: 0.83)
- Token cost: 0 input · 0 output

## Community Hubs (Navigation)
- [[_COMMUNITY_Album API Routes|Album API Routes]]
- [[_COMMUNITY_Auth & Free Tier Concepts|Auth & Free Tier Concepts]]
- [[_COMMUNITY_MCP Server Tools|MCP Server Tools]]
- [[_COMMUNITY_TikTok & Vercel Integration|TikTok & Vercel Integration]]
- [[_COMMUNITY_Frontend Routing|Frontend Routing]]
- [[_COMMUNITY_Cloud Run Scraper|Cloud Run Scraper]]
- [[_COMMUNITY_MCP API Handler|MCP API Handler]]
- [[_COMMUNITY_OAuth & Login Flow|OAuth & Login Flow]]
- [[_COMMUNITY_Database Library|Database Library]]
- [[_COMMUNITY_Logger Utilities|Logger Utilities]]
- [[_COMMUNITY_Navbar Component|Navbar Component]]
- [[_COMMUNITY_Collections Page|Collections Page]]
- [[_COMMUNITY_Slideshows Page|Slideshows Page]]
- [[_COMMUNITY_Hero Component|Hero Component]]
- [[_COMMUNITY_Pricing Component|Pricing Component]]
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
- [[_COMMUNITY_Community 45|Community 45]]
- [[_COMMUNITY_Community 57|Community 57]]
- [[_COMMUNITY_Community 69|Community 69]]
- [[_COMMUNITY_Community 70|Community 70]]
- [[_COMMUNITY_Community 71|Community 71]]

## God Nodes (most connected - your core abstractions)
1. `getSessionUser()` - 22 edges
2. `readJson()` - 19 edges
3. `getApiKeyUser()` - 13 edges
4. `storageReady()` - 11 edges
5. `bucket()` - 11 edges
6. `signView()` - 11 edges
7. `Free-User Limits` - 10 edges
8. `_run()` - 8 edges
9. `api/mcp.js` - 8 edges
10. `Route /onboarding` - 7 edges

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

## Communities (72 total, 38 thin omitted)

### Community 0 - "Album API Routes"
Cohesion: 0.09
Nodes (21): handler(), handler(), handler(), handler(), handler(), handler(), handler(), handler() (+13 more)

### Community 1 - "Auth & Free Tier Concepts"
Cohesion: 0.05
Nodes (42): Better Auth Session Checker, Free-Tier Caps (5 albums, 10 images, 3 scripts), MCP OAuth 2.1 Authorization Server, Promise.allSettled Parallel Render Pattern, Railway Express Backend Convention, Supabase Storage (slidr-media bucket), api/dev-login.js, api/_lib/auth.js (+34 more)

### Community 2 - "MCP Server Tools"
Cohesion: 0.08
Nodes (23): BaseHTTPMiddleware, BaseModel, add_album_images(), BearerAuthMiddleware, create_album(), get_album_pictures(), list_albums(), List all your slidr albums (image collections).      Returns each album's name (+15 more)

### Community 3 - "TikTok & Vercel Integration"
Cohesion: 0.12
Nodes (16): TikTok OAuth 2.0 Flow, Vercel Hobby 12-Function Cap, backend/src/routes/slideshows.js, backend/src/routes/tiktok.js, Migrate Albums to Express Backend (Step 2: Cutover), Make Entire Banner Clickable, Delete Slideshow from Slideshows Grid, Redesign /mcp Page to Match vyral.farm/mcp (+8 more)

### Community 4 - "Frontend Routing"
Cohesion: 0.15
Nodes (17): Route /dashboard/collections, Route /login, Route /onboarding, App Router (Routes), CTAStrip Start free CTA, Footer Start free link, Hero Start free CTA, Navbar Get started CTA (+9 more)

### Community 5 - "Cloud Run Scraper"
Cohesion: 0.24
Nodes (11): Cloud Run Pinterest Scraper Service, mcp_server/_lib/pinterest.py, mcp_server/requirements.txt, mcp_server/Dockerfile, mcp_server/server.py, Caption Font Proportional Scaling, DejaVu Font Missing on Cloud Run Image Fix, Serve Public OAuth Protected-Resource Metadata on Cloud Run MCP (+3 more)

### Community 6 - "MCP API Handler"
Cohesion: 0.29
Nodes (5): bufferBody(), buildServer(), handler(), makeRegister(), userIdFromToken()

### Community 7 - "OAuth & Login Flow"
Cohesion: 0.27
Nodes (10): better-auth Session/OAuth, MCP OAuth Login Resume Flow, Dev Login API Handler, isLocalHost Gate, next Param Same-Origin Redirect, Login Page Component, Dev Login Button (local-only), handleGoogle Sign-In Handler (+2 more)

### Community 8 - "Database Library"
Cohesion: 0.42
Nodes (8): add_image(), create_album(), get_album(), get_images(), get_user(), list_albums(), _run(), user_id_for_token()

### Community 9 - "Logger Utilities"
Cohesion: 0.6
Nodes (3): emit(), logError(), logInfo()

### Community 45 - "Community 45"
Cohesion: 0.67
Nodes (3): docs/onboarding-flow-spec.md, Onboarding Flow Spec (Draft), Onboarding Flow Spec v2 (6-page Founder Flow)

## Knowledge Gaps
- **49 isolated node(s):** `BaseModel`, `BaseHTTPMiddleware`, `Verify that your slidr credentials are working.      Returns the email or name`, `List all your slidr albums (image collections).      Returns each album's name`, `Create a new image collection (album).      Args:         name: A descriptive` (+44 more)
  These have ≤1 connection - possible missing edges or undocumented components.
- **38 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `Onboarding Flow Pages (Build)` connect `Frontend Routing` to `Auth & Free Tier Concepts`, `TikTok & Vercel Integration`?**
  _High betweenness centrality (0.020) - this node is a cross-community bridge._
- **Why does `Slideshows Land in Slideshows Section (not Collections)` connect `TikTok & Vercel Integration` to `Auth & Free Tier Concepts`?**
  _High betweenness centrality (0.019) - this node is a cross-community bridge._
- **Why does `api/mcp.js` connect `Auth & Free Tier Concepts` to `TikTok & Vercel Integration`, `Cloud Run Scraper`?**
  _High betweenness centrality (0.017) - this node is a cross-community bridge._
- **Are the 6 inferred relationships involving `getSessionUser()` (e.g. with `handler()` and `handler()`) actually correct?**
  _`getSessionUser()` has 6 INFERRED edges - model-reasoned connections that need verification._
- **Are the 8 inferred relationships involving `readJson()` (e.g. with `handler()` and `handler()`) actually correct?**
  _`readJson()` has 8 INFERRED edges - model-reasoned connections that need verification._
- **Are the 4 inferred relationships involving `getApiKeyUser()` (e.g. with `handler()` and `handler()`) actually correct?**
  _`getApiKeyUser()` has 4 INFERRED edges - model-reasoned connections that need verification._
- **Are the 3 inferred relationships involving `storageReady()` (e.g. with `handler()` and `handler()`) actually correct?**
  _`storageReady()` has 3 INFERRED edges - model-reasoned connections that need verification._