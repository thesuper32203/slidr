# Handoff: Clean up tiktok-media Supabase bucket after publish

## Context

When a user publishes a slideshow to TikTok, the backend pre-uploads JPEG copies of each slide to a public Supabase bucket called `tiktok-media`. These files are never deleted and accumulate indefinitely.

## What needs to be done

After `pollPublishStatus` resolves (success or failure), delete the uploaded files from the `tiktok-media` bucket.

## Where to make the change

**File:** `backend/src/routes/tiktok.js`

The publish endpoint (`POST /api/tiktok/publish`) already has the slide IDs available in `slidesRes.rows`. The cleanup should happen after `pollPublishStatus` returns, regardless of success or failure.

## Storage helper to add

**File:** `backend/src/lib/storage.js`

Add a cleanup function alongside the existing `uploadTikTokImage`:

```js
export async function deleteTikTokImages(slideIds) {
  if (!client || !slideIds.length) return
  const paths = slideIds.map((id) => `${id}.jpg`)
  await client.storage.from(TIKTOK_BUCKET).remove(paths)
}
```

## How to use it in tiktok.js

Import `deleteTikTokImages` from `../lib/storage.js`, then after the `pollPublishStatus` call:

```js
const slideIds = slidesRes.rows.map((s) => s.id)
const status = await pollPublishStatus(token, publishId, { userId: user.id })

// Clean up tiktok-media bucket regardless of outcome
deleteTikTokImages(slideIds).catch(() => {}) // fire and forget, don't fail the response

if (status.failed) { ... }
```

Fire-and-forget with `.catch(() => {})` so a cleanup failure never breaks the response to the user.

## Testing

1. Publish a slideshow to TikTok
2. Check the `tiktok-media` bucket in Supabase dashboard — files should appear briefly then be gone after the publish completes
3. Confirm the TikTok draft still lands correctly (cleanup happens after TikTok has already pulled the images)
