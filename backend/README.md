# slidr-api (Express backend)

Express API that serves slidr endpoints off Vercel's serverless function limit.
First resource migrated: **scripts**. Frontend is untouched — traffic reaches
this server via a Vercel `/api/*` rewrite, so requests stay same-origin and the
better-auth session cookie keeps working.

During migration this app only **validates** sessions (the "checker"). Login,
Google OAuth, and the cookie are still issued by better-auth on Vercel. Because
this app shares the same `BETTER_AUTH_SECRET` and `DATABASE_URL`, it can validate
a cookie that Vercel minted.

## Run locally
```
cd backend
npm install
npm start            # reads ../.env.local, listens on :8080
```
- `GET /health` → `{ ok: true, db: "up" }` (DB connectivity check)
- `GET /api/scripts` without a session cookie → 401 (auth check working)

## Required env vars (set these in Railway)
| var | purpose |
| --- | --- |
| `DATABASE_URL` | Supabase Postgres connection string (same as Vercel) |
| `BETTER_AUTH_SECRET` | MUST match Vercel exactly, or cookies won't validate |
| `BETTER_AUTH_URL` | public origin (the slidr domain) |
| `BETTER_AUTH_TRUSTED_ORIGINS` | comma-separated trusted origins |
| `CORS_ORIGINS` | optional extra browser origins (comma-separated) |
| `PORT` | provided by Railway automatically |

SSL is auto-disabled only for localhost / `sslmode=disable` connection strings;
Supabase connects with SSL.

## Deploy to Railway
1. New project → Deploy from this GitHub repo.
2. Set **Root Directory** = `backend`.
3. Build = `npm install`, Start = `npm start` (auto-detected from package.json).
4. Add the env vars above (copy `DATABASE_URL` + `BETTER_AUTH_SECRET` from Vercel).
5. Deploy, then hit `https://<railway-url>/health` to confirm.

## Wire the frontend (after Railway is live)
Add to root `vercel.json` `rewrites` (BEFORE the SPA catch-all), then redeploy
the frontend on Vercel:
```json
{ "source": "/api/scripts/:path*", "destination": "https://<railway-url>/api/scripts/:path*" }
```
This sends only `/api/scripts/*` to Railway; everything else stays on Vercel.
Remove the rewrite to instantly fall back to the Vercel `api/scripts*` functions
(kept in place until cutover). Once verified in prod, delete those Vercel files.
