# Vyral MCP — Reverse-Engineered Spec (Core Pipeline)

Reverse-engineered purely from the live MCP tool schemas + descriptions (no source access).
Scope: the **core "make the PNGs" pipeline** — sourcing → collections → build → edit → download.
Templates, autopilot, TikTok publishing, credits, and brand profile are intentionally out of scope.

> **The one big insight:** Vyral's MCP is only a *control surface*. The hard part — the server-side
> **render engine** that composites captions, an overlay scrim, and fonts onto images to emit slide
> PNGs — is **not** exposed by any tool. Reverse-engineering the MCP gives you the exact API contract
> and data model for free; you still have to build the renderer. That's the real work in slidr.

---

## 1. System shape

```
┌─────────────┐   search    ┌──────────────────┐
│ image source│────────────▶│  Collections     │  (named image buckets, reusable)
│ (your lib)  │  add images │  albums + images │
└─────────────┘             └────────┬─────────┘
                                     │ imageSource: collection | provided_urls | stock
                                     ▼
                            ┌──────────────────┐
                            │  build_slideshow │  ← THE RENDER ENGINE (not exposed)
                            │  captions+overlay│     composites text onto images → PNGs
                            │  → slide PNG URLs│
                            └────────┬─────────┘
                                     │ slideshow_id + slide urls + edit_url
                          ┌──────────┴──────────┐
                          ▼                     ▼
                   ┌────────────┐        ┌──────────────┐
                   │update_slide│        │ download zip │
                   │(re-render 1)│       │ (export PNGs)│
                   └────────────┘        └──────────────┘
```

Three image-source modes feed the builder:
- `provided_urls` — explicit list of image URLs (≤20). **Auto-saved into a niche-named collection** for free reuse later.
- `collection` — an existing collection id (the cheap path on repeat builds).
- `stock` — a `stockQuery` string; the server picks stock images. The no-good-images fallback.

---

## 2. Reverse-engineered data model

Inferred from the tool surface; field names are best-guess where not directly observable.

| Entity | Fields (inferred) | Evidence in the tools |
|---|---|---|
| **collection** | `id` (int, >0), `name` (≤120 chars), `user_id`, `created_at` | `create_collection{name}`, `list_collections`, ids are positive ints |
| **collection_image** | `id`, `collection_id`, `image_url` (Vyral-hosted JPEG), `position`, `created_at` | `add_collection_image{collection_id,image_url}` re-encodes to JPEG + strips EXIF; `list_collection_images{collection_id,limit≤100,offset}` is paginated |
| **slideshow** | `id` (int, >0), `folder_name`, `slides[]`, `edit_url`, `status` | `build_slideshow` returns slide PNG URLs + `folder_name`; `get_slideshow_status{slideshow_id}` polls |
| **slide** | `slide_index` (0-based), `caption`, `image_url`, caption transform (`x,y,scale,color,font`), `background_image_url` | `update_slide` parameters |

**Build inputs** (the full `build_slideshow` contract):

| Param | Type | Notes |
|---|---|---|
| `niche` *(req)* | string ≤200 | subject/topic; also names the auto-saved collection |
| `goal` *(req)* | string ≤500 | what the slideshow advertises / the slide's purpose |
| `imageSource` *(req)* | enum `provided_urls`\|`collection`\|`stock` | picks one of the three below |
| `imageUrls` | string[] ≤20 | when `provided_urls` |
| `collectionId` | int >0 | when `collection` |
| `stockQuery` | string ≤200 | when `stock` |
| `numSlides` | int 1–20 | |
| `slides[]` | `{caption ≤500, textPosition?}` | hook = first slide, CTA = last slide |
| `aspectRatio` | enum `4:5`\|`9:16`\|`1:1` | |
| `textPosition` | enum `top`\|`center`\|`bottom` | **slideshow-wide** default `center` |
| `overlay` | bool (default true) | dark scrim behind caption |
| `overlayOpacity` | int 0–100 (default 30) | scrim darkness |
| `tone` / `audience` / `hasProduct` / `productDescription` | strings/bool | copy-generation hints |

**Build output** (inferred return shape):
```jsonc
{
  "slideshow_id": 123,
  "folder_name": "fitness-tips-2026...",
  "slides": [{ "index": 0, "url": "https://.../slide-0.png", "caption": "..." }],
  "edit_url": "https://vyral.site/edit/123",
  "credits_spent": 10,
  "credits_remaining": 240
}
```

---

## 3. Core tools — exact contracts

### Sourcing — `search_pinterest` → **replace with your image-search library**
- **Input:** `{ q: string, limit?: 1–30 }`
- **Returns:** `{ pins: [{ image_url }], from_mega, from_apify, credits_remaining }`
- **Cost cascade (the clever bit):** serves from a free shared library first, only pays for fresh pulls
  to cover the shortfall. The more a niche is sourced, the cheaper it gets.
- **Hard rule baked into the tool:** never feed images with **baked-in text / logo / watermark** to the
  builder — they collide with the rendered caption. The model is told to visually inspect and pick clean pins.
- **In slidr:** this is your swap point. Your library returns image URLs; everything downstream is unchanged.

### `create_collection` `{ name ≤120 }` → `{ id }`
### `add_collection_image` `{ collection_id, image_url }`
- Server **downloads the URL, re-encodes to JPEG, strips EXIF**, re-hosts it. Used both to save the user's
  own images and to persist sourced pins.
### `list_collections` → `[{ id, name, ... }]`
### `list_collection_images` `{ collection_id, limit≤100, offset }` → paginated images

### `build_slideshow` — the engine (see §2 for full params)
- Renders **synchronously**, returns slides directly. `get_slideshow_status{slideshow_id}` is only a fallback poll.
- Caption rules encoded in the schema:
  - **No emojis** — the caption font can't render them; they're stripped on build.
  - First slide caption = hook; last = CTA.
  - Leave per-slide `textPosition` **unset** unless explicitly asked, or you get an inconsistent deck.

### `update_slide` — re-render one slide (free)
- **Input:** `{ slideshow_id, slide_index (0-based), caption?, x?, y?, scale?, color?(#hex), font?, background_image_url? }`
- `x` = left edge fraction (≈0–0.34), `y` = top fraction (0–0.98), `scale` 0.4–3. **Send `x,y,scale` together.**
- Fonts: `TikTokDisplay-Bold`, `Barlow`, `Anton`, `BebasNeue-Regular`.
- This is the backing call for an inline slide editor UI.

### `download_collection` `{ collection_id }` → `{ download_url }`
- Returns a browser link to a single **zip of all images**. (Vyral zips a *collection*; for slidr you'll
  more likely want to zip a *slideshow's PNGs* — same mechanic, different source set.)

---

## 4. The end-to-end loop

```
1. user describes a slideshow in plain language
2. search images (your lib)            ──▶ list of clean image URLs
3. (optional) create_collection + add_collection_image  ──▶ persist for reuse
4. build_slideshow(niche, goal, imageSource, captions, layout)  ──▶ slide PNGs + edit_url
5. update_slide(...) to tweak any single slide (free, re-render)
6. download zip OR hand back PNG urls
```
Design principle from the tool prose: **the user leads in plain language; you just do the thing**, then
remind them everything is editable (swap image, change caption, redo a slide, re-search). No wizard.

---

## 5. Mapping onto slidr (what exists vs. what's missing)

| Vyral concept | slidr today | Gap to close |
|---|---|---|
| collection | `public.albums` (`id, user_id, name, search_query, created_at`) | none — albums **are** collections |
| collection_image | `public.images` (`id, user_id, album_id, storage_path, position`) in bucket `slidr-media`, served via `signView()` signed URLs | none — image storage already matches |
| `add_collection_image` (download URL → re-encode JPEG → re-host) | upload is **raw bytes only** (`api/albums/[id]/images.js`) | add an **"add by URL"** path: fetch URL → re-encode/strip EXIF → upload to bucket → insert row |
| `search_pinterest` | albums carry a `search_query` but there's **no sourcing endpoint** | add `POST /api/v1/source` wrapping **your image-search library** → returns clean URLs |
| `build_slideshow` | **nothing** — no renderer | build the render engine (see §6) + a `slideshows`/`slides` table |
| `update_slide` | nothing | per-slide re-render endpoint once the renderer exists |
| `download_collection` | nothing | zip endpoint over a slideshow's PNGs |

slidr already has the auth + storage substrate: session auth (`getSessionUser`) for first-party,
API-key auth (`getApiKeyUser`) for `/api/v1`, Supabase bucket + signed URLs. You're ~40% there.

---

## 6. The renderer (the actual build)

`build_slideshow` is the only thing you can't copy from the MCP surface — you implement it. What it must do
per slide: load background image → optionally draw a dark scrim (`overlay`, `overlayOpacity` 0–100) →
draw the caption at `textPosition` (top/center/bottom) in one of 4 fonts → export PNG at the chosen
`aspectRatio` (4:5 / 9:16 / 1:1) → upload to storage → return signed URL.

Renderer options for a Vercel/Node stack:

| Approach | Lib | Fit |
|---|---|---|
| **Canvas API** | `@napi-rs/canvas` | **Recommended.** Pure-native, no headless browser, fast cold start, easy text metrics for x/y/scale. Works in Vercel Node functions. |
| SVG → PNG | `satori` + `@resvg/resvg-js` | Great if you want JSX/CSS layout for captions; heavier. |
| Image compositing | `sharp` (+ SVG text layer) | Good for overlays; text layout is more manual. |
| Headless | `puppeteer-core` + `@sparticuz/chromium` | Most flexible (real CSS) but slow cold starts; avoid unless you need full HTML. |

Suggested `slideshows` schema (minimal, core-pipeline):
```sql
create table public.slideshows (
  id           bigserial primary key,
  user_id      text not null,
  album_id     bigint references public.albums(id),
  niche        text, goal text,
  aspect_ratio text default '4:5',
  overlay      boolean default true,
  overlay_opacity int default 30,
  text_position text default 'center',
  folder_name  text,
  created_at   timestamptz default now()
);
create table public.slides (
  id            bigserial primary key,
  slideshow_id  bigint references public.slideshows(id) on delete cascade,
  slide_index   int not null,
  caption       text,
  storage_path  text,          -- rendered PNG in slidr-media
  -- caption transform, mirrors update_slide:
  x real, y real, scale real, color text, font text,
  background_path text
);
```

Endpoints to add (mirror the tool names so the contract stays recognizable):
- `POST /api/v1/source` — `{ q, limit }` → your image lib → `{ images:[{url}] }`
- `POST /api/v1/albums/:id/images/from-url` — `{ image_url }` → fetch+re-encode+store
- `POST /api/v1/slideshows` — the `build_slideshow` contract → renders → `{ slideshow_id, slides[] }`
- `PATCH /api/v1/slideshows/:id/slides/:index` — the `update_slide` contract → re-render one
- `GET /api/v1/slideshows/:id/download` — zip the PNGs

---

## 7. Gotchas worth copying (encoded in Vyral's tool prose)

1. **Captions are plain text, no emojis** — strip them; the display fonts can't render them.
2. **Reject baked-in text/logo/watermark images** for sourced pins (user-uploaded images may contain text).
3. **`textPosition` is slideshow-wide by default** — don't anchor individual slides differently unless asked,
   or the deck looks inconsistent.
4. **First slide = hook, last slide = CTA** — bake this into your caption generation.
5. **Re-encode to JPEG + strip EXIF on ingest** — privacy + consistent decoding for the renderer.
6. **Editing is free, building costs** — Vyral charges per build + per fresh image; if slidr ever meters,
   make `update_slide` free and only charge `build_slideshow` + fresh sourcing.
7. **Reuse collections on repeat builds** — `imageSource: collection` avoids re-sourcing; cache aggressively.

---

## 8. Conversation & onboarding flow — what Vyral actually asks the user

This is the *behavioral* contract (from the MCP server's own instructions + the `welcome` / `get_tutorial`
/ `search_pinterest` tool prose), not the JSON schema. It's the part you felt as a user.

### 8a. Session open — the "have you used Vyral before?" handshake
The very first thing, before any research or build, is a single `welcome` call. **The agent is told NOT
to type the "have you used Vyral before?" question itself** — `welcome` emits it as a native clickable
prompt (MCP *elicitation*) where the host supports it, and falls back to plain text otherwise. The agent
then routes on what `welcome` returns:

| `welcome` returns | Meaning | Agent behavior |
|---|---|---|
| first-timer (`used_before:false`) | new user | call `get_tutorial`, deliver it, then **stop and let them drive** — no building, no follow-up questions |
| `ask` + `options` | host can't show a popup | re-ask "used Vyral before?" using the agent's *own* clickable UI, then onboard per the same rules |
| returning (`used_before:true`) | known user | reply briefly, **follow their lead, do not interrogate** |

- For returning users, `welcome` *also* offers "skip this intro next time?" — recorded via
  `set_intro_preference{skip:true|false}`. So the onboarding question is asked **once per user**, not per slideshow.
- The first-timer tutorial (from `get_tutorial`) covers: the optimal path to a viral slideshow, how to
  promote an app, and a reminder that **the user controls everything** (swap images, name a specific
  person/look, request a specific search, change captions, iterate).

### 8b. Making a slideshow — it does NOT interview you
The governing principle (verbatim intent): *"this is vibe-making, not a wizard… NEVER force a guided flow,
a checklist, or a string of interview questions."* The user describes what they want in plain language and
the agent just does it. Two reflexes are mandated:
1. **Do what they literally asked** — including "unusual" requests (reuse one photo across slides, use a
   specific named creator/look, a specific search term).
2. **After delivering, remind them everything is editable** — swap an image, change a caption, redo a
   slide, run a different search.

So the agent does **not** ask for niche / goal / aspect ratio / caption count up front. It *infers*
`niche`, `goal`, and `imageSource` (the 3 required build params) from the natural-language request and
builds. Layout knobs (`textPosition`, `overlay`, `overlayOpacity`) are only set when the user mentions them.

### 8c. The ONE question before fetching images
There is exactly one prompt Vyral is told to raise *before sourcing*: a **cost-saver reuse check**.
`search_pinterest`'s instructions say to first call `list_collections`, and **if an on-niche collection
already exists** (every build auto-saves its images into a niche-named collection), *ask the user whether
to reuse those saved images (free) or source fresh ones* — only pull fresh if they choose fresh or have
nothing reusable. Beyond that one question, it just searches for exactly what was asked.

### 8d. Representative transcript
```
[session opens]  ->  welcome()  ->  "Have you used Vyral before?"  [Yes] [No]
  No  -> get_tutorial() -> short how-it-works, then: "what do you want to make?"
  Yes -> "Hey - what are we making today?"

User: "make me a 5-slide slideshow about cozy fall coffee recipes"
  -> (infers niche='cozy fall coffee', goal='engagement/recipes', no interview)
  -> list_collections() -> finds existing 'cozy fall coffee' collection
  -> ASK: "I've got saved coffee images from before - reuse those (free) or pull fresh?"
  User: "fresh"
  -> search_pinterest(q='cozy fall coffee recipes', limit=...)  -> clean pins
  -> build_slideshow(niche, goal, imageSource='provided_urls', slides=[hook...CTA])
  -> returns 5 PNGs + edit_url
  -> "Here they are 1-5. Want to swap any image, tweak a caption, or redo a slide?"
```

### 8e. What this means for slidr
- The "used it before?" popup is an **MCP-host elicitation** pattern. In your own React app you don't need
  it — first-run state lives in your UI/DB. If you *do* expose slidr as an MCP server, replicate the
  `welcome` -> elicitation -> `get_tutorial` handshake and a `set_intro_preference`-style flag.
- **Copy the anti-wizard default:** take a plain-language prompt, infer niche/goal/source, build, then
  invite edits. Don't gate image fetching behind a form.
- **Copy the single reuse prompt:** before calling your image-search library, check whether the album
  already has on-niche images and offer reuse (free) vs fresh fetch. It's the only justified interruption.
