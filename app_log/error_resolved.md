# Resolved Errors

<!-- Append entries here. Format:
## <Error title>
**Error:** <message> | **Cause:** <root cause> | **Fix:** <what was done> | **Files:** <list>
-->

## Cloud Run scraper /search returns 500 (then []) instead of Pinterest URLs
**Error:** `GET /search` → 500 `TypeError: Object of type ... is not JSON serializable` (some queries); after a first fix, every query → `[]`. | **Cause:** pinscrape's `PinImage.url` is a pydantic `HttpUrl`, not a `str`, so `json.dumps` can't serialize the list; the first fix filtered by `isinstance(u, str)`, which dropped every HttpUrl → empty. | **Fix:** in `pinterest.search`, `str()`-coerce each result then keep only `http`-prefixed strings (`[str(u) for u in raw][...]`). | **Files:** mcp_server/_lib/pinterest.py, mcp_server/server.py

## Vercel search_images returns "not configured"/error after setting env vars
**Error:** `search_images` returned the not-configured/temporarily-unavailable branch even though `vercel env add` reported success; `vercel env pull` showed `SCRAPER_URL=""`/`SCRAPER_API_KEY=""`. | **Cause:** piping a value to `vercel env add` from PowerShell (`"x" | vercel env add`) set empty values; separately, `vercel env pull` masks CLI-added "sensitive" vars as `""` so it can't be used to verify. | **Fix:** re-add via `cmd /c "echo <value>| vercel env add NAME production"`, then `vercel --prod`; verify by calling the tool, not by `env pull`. | **Files:** (Vercel project env: SCRAPER_URL, SCRAPER_API_KEY)

## TikTok callback redirect double /dashboard
**Error:** Post-connect redirect went to /dashboard/dashboard/settings?tiktok=connected (404) | **Cause:** Hardcoded double "dashboard" segment in callback redirect | **Fix:** Redirect to /dashboard/settings?tiktok=connected | **Files:** backend/src/routes/tiktok.js

## Feedback button stuck on "Sending…", no email received
**Error:** POST /api/feedback never returns; UI spinner hangs indefinitely | **Cause:** nodemailer Gmail SMTP transport had no connection/socket timeout and FEEDBACK_EMAIL_USER/PASS were unset on Railway, so the SMTP handshake hung forever | **Fix:** Switched to Resend API with explicit env-var guard and fast error responses | **Files:** backend/src/routes/feedback.js
