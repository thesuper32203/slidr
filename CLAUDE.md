# slidr — Claude Code Instructions

## Project Overview
TikTok slideshow automation landing page

Tech stack: React + Vite (frontend on Vercel) + Express backend on Railway + Supabase (Postgres + storage) + better-auth

## Backend — Express on Railway (Mandatory for new endpoints)
Build ALL new backend endpoints as Express routes in `backend/` (deployed on Railway at `https://slidr-production.up.railway.app`). Do NOT add new Vercel serverless functions under `api/` — Vercel Hobby caps deployments at 12 functions and the project already migrated its data APIs (scripts, albums, images) to escape that limit.

To add an endpoint:
1. Add a router in `backend/src/routes/`, mount it in `backend/src/index.js`.
2. Add `/api/<resource>` + `/api/<resource>/:path*` rewrites to `vercel.json` (so the untouched frontend reaches it same-origin).
3. Auth = "checker" only: `getSessionUser(req)` validates the better-auth cookie via shared `BETTER_AUTH_SECRET` + `DATABASE_URL`. Login/cookie are still issued by better-auth on Vercel.
4. Railway env vars (set in its dashboard): `DATABASE_URL`, `BETTER_AUTH_SECRET`, and for storage `SUPABASE_URL` + `SUPABASE_SERVICE_ROLE_KEY`.

Still on Vercel intentionally (not migrated): `api/auth/[...all]`, `api/mcp`, `api/oauth-*`, `api/api-keys*`, `api/v1/*`.

## Git Workflow — Mandatory
1. Create a branch before touching any code: `git checkout -b <type>/<description>`
2. Commit all changes on the branch, then stop and notify the user to test
3. Only push to `main` after the user explicitly approves
4. Never commit directly to `main`

## Clarification Before Acting — Mandatory
Before starting any task, ask targeted questions to eliminate ambiguity:
- Scope: which files, components, or flows?
- Behavior: expected outcome, edge cases, error states?
- Data: state, API calls, or DB tables involved?
Only ask what is genuinely unclear. Do not start implementation until answered.

## App Log — Always Maintain
After every code change, append to `app_log/progress.md`:
```
## YYYY-MM-DD — <short title>
- Files changed: <list>
- What changed and why
```
When an error is resolved, append to `app_log/error_resolved.md`:
```
## <Error title>
**Error:** <message> | **Cause:** <root cause> | **Fix:** <what was done> | **Files:** <list>
```
Before fixing any error, first check `app_log/error_resolved.md` for a prior occurrence.

## Graphify + Obsidian — Mandatory Every Session

Vault path: `C:\Users\Thesu\OneDrive\Documents\Obsidian Vaults\slidr Memory`

### Session Start (before touching any code)
1. Read the 2 most recent files in vault `logs/`
2. Query `graphify-out/graph.json` or vault `graphify/slidr/` notes for files you're about to touch
3. Only then open raw code files

### 3-Layer Query Rule — No Exceptions
1. `graphify-out/graph.json` or `graphify/slidr/` notes — structure and connections
2. Vault `logs/` — decisions, progress, context
3. Raw code files — only when editing or when layers 1–2 are insufficient

### Session End (before stopping)
1. Run `graphify update .` in the project root
2. Create a session log: vault `logs/YYYY-MM-DD-description.md` (YAML frontmatter + wikilinks)
3. Commit + push if changes were made

Do NOT manually edit files inside `graphify-out/`. Do NOT end a session without running `graphify --update` and writing the log.

## Key Rules
- No comments unless the WHY is non-obvious
- No new abstractions beyond what the task requires
- Performance first
