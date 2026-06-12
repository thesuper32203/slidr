# Graph Report - slidr  (2026-06-12)

## Corpus Check
- 75 files · ~58,639 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 276 nodes · 311 edges · 40 communities detected
- Extraction: 88% EXTRACTED · 12% INFERRED · 0% AMBIGUOUS · INFERRED: 38 edges (avg confidence: 0.82)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `c29d5e6e`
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

## God Nodes (most connected - your core abstractions)
1. `getSessionUser()` - 22 edges
2. `readJson()` - 19 edges
3. `getApiKeyUser()` - 13 edges
4. `storageReady()` - 11 edges
5. `bucket()` - 11 edges
6. `signView()` - 11 edges
7. `_run()` - 8 edges
8. `Route /onboarding` - 7 edges
9. `handler()` - 6 edges
10. `_uid()` - 6 edges

## Surprising Connections (you probably didn't know these)
- `Progress log: Onboarding flow build` --references--> `Onboarding Page (6-step)`  [INFERRED]
  app_log/progress.md → frontend/src/pages/Onboarding.jsx
- `CTA entry points (Navbar/Hero/CTAStrip/Pricing/Footer)` --references--> `Hero Start free CTA`  [INFERRED]
  docs/onboarding-flow-spec.md → frontend/src/components/Hero.jsx
- `CTA entry points (Navbar/Hero/CTAStrip/Pricing/Footer)` --references--> `CTAStrip Start free CTA`  [INFERRED]
  docs/onboarding-flow-spec.md → frontend/src/components/CTAStrip.jsx
- `CTA entry points (Navbar/Hero/CTAStrip/Pricing/Footer)` --references--> `Pricing tier Get started CTAs`  [INFERRED]
  docs/onboarding-flow-spec.md → frontend/src/components/Pricing.jsx
- `CTA entry points (Navbar/Hero/CTAStrip/Pricing/Footer)` --references--> `Navbar Get started CTA`  [INFERRED]
  docs/onboarding-flow-spec.md → frontend/src/components/Navbar.jsx

## Communities (63 total, 33 thin omitted)

### Community 0 - "Community 0"
Cohesion: 0.13
Nodes (11): handler(), handler(), handler(), handler(), handler(), getSessionUser(), rawBody(), limitResponse() (+3 more)

### Community 1 - "Community 1"
Cohesion: 0.08
Nodes (23): BaseHTTPMiddleware, BaseModel, add_album_images(), BearerAuthMiddleware, create_album(), get_album_pictures(), list_albums(), List all your slidr albums (image collections).      Returns each album's name (+15 more)

### Community 2 - "Community 2"
Cohesion: 0.16
Nodes (11): handler(), handler(), handler(), getApiKeyUser(), readJson(), signView(), handler(), handler() (+3 more)

### Community 3 - "Community 3"
Cohesion: 0.16
Nodes (17): Route /dashboard/collections, Route /login, Route /onboarding, App Router (Routes), CTAStrip Start free CTA, Footer Start free link, Hero Start free CTA, Navbar Get started CTA (+9 more)

### Community 4 - "Community 4"
Cohesion: 0.29
Nodes (5): bufferBody(), buildServer(), handler(), makeRegister(), userIdFromToken()

### Community 5 - "Community 5"
Cohesion: 0.42
Nodes (8): add_image(), create_album(), get_album(), get_images(), get_user(), list_albums(), _run(), user_id_for_token()

### Community 6 - "Community 6"
Cohesion: 0.6
Nodes (3): emit(), logError(), logInfo()

## Knowledge Gaps
- **17 isolated node(s):** `BaseModel`, `BaseHTTPMiddleware`, `Verify that your slidr credentials are working.      Returns the email or name`, `List all your slidr albums (image collections).      Returns each album's name`, `Create a new image collection (album).      Args:         name: A descriptive` (+12 more)
  These have ≤1 connection - possible missing edges or undocumented components.
- **33 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `getSessionUser()` connect `Community 0` to `Community 2`?**
  _High betweenness centrality (0.018) - this node is a cross-community bridge._
- **Why does `readJson()` connect `Community 2` to `Community 0`?**
  _High betweenness centrality (0.013) - this node is a cross-community bridge._
- **Why does `signView()` connect `Community 2` to `Community 0`, `Community 4`?**
  _High betweenness centrality (0.013) - this node is a cross-community bridge._
- **Are the 6 inferred relationships involving `getSessionUser()` (e.g. with `handler()` and `handler()`) actually correct?**
  _`getSessionUser()` has 6 INFERRED edges - model-reasoned connections that need verification._
- **Are the 8 inferred relationships involving `readJson()` (e.g. with `handler()` and `handler()`) actually correct?**
  _`readJson()` has 8 INFERRED edges - model-reasoned connections that need verification._
- **Are the 4 inferred relationships involving `getApiKeyUser()` (e.g. with `handler()` and `handler()`) actually correct?**
  _`getApiKeyUser()` has 4 INFERRED edges - model-reasoned connections that need verification._
- **Are the 3 inferred relationships involving `storageReady()` (e.g. with `handler()` and `handler()`) actually correct?**
  _`storageReady()` has 3 INFERRED edges - model-reasoned connections that need verification._