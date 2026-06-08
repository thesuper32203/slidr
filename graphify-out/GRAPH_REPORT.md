# Graph Report - slidr  (2026-06-08)

## Corpus Check
- 56 files · ~33,664 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 157 nodes · 172 edges · 7 communities detected
- Extraction: 87% EXTRACTED · 13% INFERRED · 0% AMBIGUOUS · INFERRED: 23 edges (avg confidence: 0.8)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `2bae804a`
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

## God Nodes (most connected - your core abstractions)
1. `getSessionUser()` - 13 edges
2. `readJson()` - 12 edges
3. `getApiKeyUser()` - 11 edges
4. `signView()` - 9 edges
5. `storageReady()` - 8 edges
6. `bucket()` - 8 edges
7. `_run()` - 8 edges
8. `handler()` - 6 edges
9. `_uid()` - 6 edges
10. `handler()` - 5 edges

## Surprising Connections (you probably didn't know these)
- `handler()` --calls--> `readJson()`  [INFERRED]
  api/albums.js → api/_lib/http.js
- `handler()` --calls--> `readJson()`  [INFERRED]
  api/api-keys.js → api/_lib/http.js
- `handler()` --calls--> `readJson()`  [INFERRED]
  api/albums/[id].js → api/_lib/http.js
- `handler()` --calls--> `getSessionUser()`  [INFERRED]
  api/api-keys/[id].js → api/_lib/auth.js
- `handler()` --calls--> `getApiKeyUser()`  [INFERRED]
  api/v1 copy/v1/me.js → api/_lib/apikey.js

## Communities (47 total, 2 thin omitted)

### Community 0 - "Community 0"
Cohesion: 0.1
Nodes (21): BaseHTTPMiddleware, add_album_images(), BearerAuthMiddleware, create_album(), get_album_pictures(), list_albums(), List all your slidr albums (image collections).      Returns each album's name, Create a new image collection (album).      Args:         name: A descriptive na (+13 more)

### Community 1 - "Community 1"
Cohesion: 0.23
Nodes (11): handler(), handler(), handler(), handler(), handler(), handler(), getSessionUser(), rawBody() (+3 more)

### Community 2 - "Community 2"
Cohesion: 0.25
Nodes (6): getApiKeyUser(), readJson(), handler(), handler(), handler(), handler()

### Community 3 - "Community 3"
Cohesion: 0.42
Nodes (8): add_image(), create_album(), get_album(), get_images(), get_user(), list_albums(), _run(), user_id_for_token()

### Community 4 - "Community 4"
Cohesion: 0.53
Nodes (4): bufferBody(), buildServer(), handler(), userIdFromToken()

## Knowledge Gaps
- **13 isolated node(s):** `BaseHTTPMiddleware`, `Verify that your slidr credentials are working.      Returns the email or name`, `List all your slidr albums (image collections).      Returns each album's name`, `Create a new image collection (album).      Args:         name: A descriptive`, `Get all pictures saved in an album.      Args:         album_id: The id retur` (+8 more)
  These have ≤1 connection - possible missing edges or undocumented components.
- **2 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `signView()` connect `Community 1` to `Community 2`, `Community 4`?**
  _High betweenness centrality (0.017) - this node is a cross-community bridge._
- **Why does `readJson()` connect `Community 2` to `Community 1`?**
  _High betweenness centrality (0.015) - this node is a cross-community bridge._
- **Are the 6 inferred relationships involving `getSessionUser()` (e.g. with `handler()` and `handler()`) actually correct?**
  _`getSessionUser()` has 6 INFERRED edges - model-reasoned connections that need verification._
- **Are the 5 inferred relationships involving `readJson()` (e.g. with `handler()` and `handler()`) actually correct?**
  _`readJson()` has 5 INFERRED edges - model-reasoned connections that need verification._
- **Are the 4 inferred relationships involving `getApiKeyUser()` (e.g. with `handler()` and `handler()`) actually correct?**
  _`getApiKeyUser()` has 4 INFERRED edges - model-reasoned connections that need verification._
- **Are the 3 inferred relationships involving `storageReady()` (e.g. with `handler()` and `handler()`) actually correct?**
  _`storageReady()` has 3 INFERRED edges - model-reasoned connections that need verification._
- **What connects `BaseHTTPMiddleware`, `Verify that your slidr credentials are working.      Returns the email or name`, `List all your slidr albums (image collections).      Returns each album's name` to the rest of the system?**
  _13 weakly-connected nodes found - possible documentation gaps or missing edges._