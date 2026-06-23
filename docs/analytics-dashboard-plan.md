# Slidr — Analytics Dashboard Plan

> Planning document only. No app code written by this doc.
> Date: 2026-06-23 · Status: Proposed

## 1. Goal

Turn `DashboardPage.jsx` from a static "current stats" card into an **analytics dashboard** where users pick a timeframe (**7 / 30 / 90 days / all-time**) and see:

- **Account-level trends** — followers, total views, likes, engagement over time (charts + delta vs. previous period).
- **Per-post performance** — every TikTok post ranked by views / engagement / shares; best & worst performers.
- **Recent posts grid** — the 10 most recent posts as cards (cover thumbnail, caption, views, likes, comments), styled like the reference screenshot.

Keep the existing **Quick actions** section unchanged at the top.

## 2. Core constraint (drives everything)

TikTok's API (`/v2/user/info`, `/v2/video/list`) returns only **current cumulative** numbers — no history. There is no "views in the last 7 days" endpoint. So **trends must be built by us**: snapshot each user's stats **once a day** into a new table, then compute period deltas from snapshots.

Implication: real trend data accrues **going forward**. "All-time" = "since the user connected / since first snapshot." We surface this honestly in the UI ("Tracking since {date}"). Current cumulative totals still show immediately (no waiting).

## 3. Data model (new Supabase `public` tables)

Standard columns per repo convention (`id uuid pk`, `created_at`, RLS deny-anon, indexes on `user_id`).

| Table | Key columns | Purpose |
|---|---|---|
| `tiktok_stat_snapshots` | `user_id`, `captured_on date`, `follower_count`, `following_count`, `video_count`, `likes_count` | One row per user per day. Account-level history. Unique `(user_id, captured_on)`. |
| `tiktok_video_snapshots` | `user_id`, `tiktok_video_id`, `captured_on date`, `view_count`, `like_count`, `comment_count`, `share_count`, `create_time`, `cover_image_url`, `title`, `video_description`, `share_url` | Per-video daily stats + display metadata. Powers per-post performance, per-post trends, **and the recent-posts grid**. Unique `(user_id, tiktok_video_id, captured_on)`. |

`create_time` (from TikTok's video object) lets us bucket posts by when they were published, independent of when we snapshot. `cover_image_url` / `title` / `video_description` are what the recent-posts cards render.

## 4. Snapshot job (the new backend piece)

**Where:** Express on Railway (per CLAUDE.md — no new Vercel functions). Add `backend/src/jobs/snapshotTikTokStats.js`.

**Trigger:** a daily scheduler. Reuse the same scheduling mechanism the **scheduled-posts worker** already uses (there's an existing scheduler/worker — confirm and piggyback on it rather than adding new infra).

**Logic per connected user:**
1. Load `tiktok_connections`, refresh token if expired (reuse `refreshAccessToken`).
2. Fetch `/v2/user/info` → upsert today's row in `tiktok_stat_snapshots`.
3. Page `/v2/video/list` (cursor pagination, `fields=id,view_count,like_count,comment_count,share_count,create_time,cover_image_url,title,video_description,share_url`) → upsert today's rows in `tiktok_video_snapshots`.
4. Idempotent: upsert on the unique keys so a re-run same day overwrites, never duplicates.

**Note:** current `/kpis` caps at `max_count: 20`. The job must paginate to capture the full catalog for accurate per-post analytics.

## 5. Read API (Express, session-cookie auth)

New router `backend/src/routes/analytics.js`, mounted in `index.js`; add `/api/analytics` + `/api/analytics/:path*` rewrites to `vercel.json`. Auth = `getSessionUser(req)`.

- `GET /api/analytics/overview?range=7|30|90|all`
  - Account trend series (array of `{date, followers, views, likes}`) for the range, derived from `tiktok_stat_snapshots`.
  - Summary KPIs for the range + **delta vs. previous equal-length period** (e.g. last 7 vs. prior 7).
  - `tracking_since` date + `connected` flag (reuse existing not-connected handling).
- `GET /api/analytics/posts?range=…&sort=views|engagement|shares`
  - Per-post rows from latest `tiktok_video_snapshots`, filtered to posts whose `create_time` falls in range (all-time = no filter), sorted; includes period-over-period view delta where two snapshots exist.

- `GET /api/analytics/recent-posts?limit=10`
  - The N most recent posts (by `create_time`) from the latest `tiktok_video_snapshots`, each with `cover_image_url`, `title`/`video_description`, `view_count`, `like_count`, `comment_count`, `share_url`. Powers the recent-posts grid.
  - **Caveat:** TikTok `cover_image_url` links expire (~6 days). The daily snapshot refreshes them, so cards stay valid as long as the job runs. If the dashboard is opened and a cover is stale, the on-demand "freshen today" snapshot (§9.3) re-pulls it.

Keep existing `/api/tiktok/stats` and `/api/tiktok/kpis` working (current-totals cards) — analytics endpoints are additive, no breaking changes.

## 6. Frontend

`DashboardPage.jsx` restructure (Quick actions stays as-is at top):

```
[ dash-head greeting ]
[ Quick actions ]            ← unchanged
[ Your TikTok ]
   ├─ Timeframe selector: 7d | 30d | 90d | All-time  (segmented control)
   ├─ Summary KPI row: Followers · Views · Likes · Engagement  (value + ▲/▼ delta vs prev period)
   ├─ Trend chart(s): views/followers over time for the range
   ├─ Top posts table: thumbnail · views · likes · shares · engagement, sortable
   └─ Recent posts grid: 10 most recent posts as cards (cover · caption · views · likes · comments)
```

Recent-posts grid mirrors the reference screenshot: responsive card grid, cover image with the view count overlaid bottom-left, caption (truncated) below, then a `likes · comments` row. Reuses the existing `formatNum` helper. **The whole card is clickable** — an `<a href={share_url} target="_blank" rel="noopener noreferrer">` wrapping each card opens the real TikTok video in a new tab. `share_url` is TikTok's canonical post link (`https://www.tiktok.com/@user/video/…`) from `/video/list`. If `share_url` is ever missing, the card renders non-clickable rather than breaking.

- New components under `src/components/dashboard/analytics/`: `TimeframeSelector`, `KpiDeltaCard`, `TrendChart`, `TopPostsTable`, `RecentPostsGrid`.
- **Charting:** add a lightweight lib (**Recharts** recommended — small, React-native, area/line). Decision point in §9.
- State: `range` drives a refetch of both endpoints; cache per-range in the existing module-cache pattern already in `DashboardPage`.
- Empty/early state: if `tracking_since` is < range or only 1 snapshot exists, show "Trends build up over the next few days — here are your current totals" and render the KPI row from current data. No blank charts.

## 7. Phased delivery (each = own branch, commit, user test, merge)

| Phase | Scope | Depends on |
|---|---|---|
| **A0** | Migration: `tiktok_stat_snapshots` + `tiktok_video_snapshots` (+ RLS, indexes, unique keys). | — |
| **A1** | Snapshot job + hook into existing daily scheduler; paginated video fetch; idempotent upsert. Backfill **today's** snapshot on deploy so data exists immediately. | A0 |
| **A2** | `GET /api/analytics/overview` + `/posts`; `vercel.json` rewrites. | A0 (A1 for real data) |
| **A3** | Timeframe selector + KPI delta row wired to `/overview` (charts stubbed). | A2 |
| **A4** | Trend chart(s) (charting lib) + early-state handling. | A3 |
| **A5** | Top-posts table sortable, wired to `/posts`. | A2, A3 |
| **A5b** | **Recent-posts grid** (10 cards, screenshot-style) wired to `/recent-posts`. Independent of trend history — works from day one. | A2 |
| **A6** | Polish: loading skeletons, responsive, dark mode, "tracking since" note. | A3–A5 |

Suggested first target after approval: **A0 + A1** (schema + snapshot job) so history starts accruing immediately while the UI is built.

## 8. Honest limitations to surface in UI

- Trends only as deep as our snapshot history (starts at deploy). All-time ≠ account lifetime initially.
- View/like counts are point-in-time daily; intra-day spikes aren't captured.
- TikTok `/video/list` returns only the authorizing user's own posts (expected — these are their slideshows).

## 9. Open decisions (confirm before coding)

1. **Scheduler reuse** — confirm the scheduled-posts worker's mechanism (Railway cron? internal `setInterval`? external trigger?) so the snapshot job piggybacks rather than adding infra. *(Investigate `backend/` scheduler before A1.)*
2. **Charting library** — Recharts (recommended) vs. visx vs. hand-rolled SVG. Affects bundle size.
3. **Snapshot cadence** — daily confirmed. Confirm time-of-day (e.g. 00:00 UTC) and whether to also snapshot on-demand when a user opens the dashboard (freshens "today").
4. **Video catalog size** — pagination depth cap? (Heavy users with thousands of posts → cap pages or batch.)
