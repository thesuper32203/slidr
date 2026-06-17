# Handoff: Remove admin allowlist disclosure in 403 response (`backend/src/lib/adminAuth.js`)

**Owner:** _unassigned_
**Severity:** Low (info disclosure of non-secret data; cleanup, not an exploitable vuln)
**Status:** Open
**File:** `backend/src/lib/adminAuth.js:11`

---

## 1. The issue

The admin guard returns the full admin allowlist (and the caller's resolved email) in the body of every 403:

```js
export async function requireAdmin(req, res, next) {
  try {
    const user = await getSessionUser(req)
    if (!user || !ADMIN_EMAILS.has(user.email)) {
      return res.status(403).json({ error: 'Forbidden', debug: { got: user?.email, allowed: [...ADMIN_EMAILS] } })  // line 11
    }
    req.user = user
    next()
  } catch (e) { next(e) }
}
```

Any forbidden — including unauthenticated (`!user`) — caller who hits an admin route receives `debug.allowed`, i.e. the list of every admin email.

## 2. Why it's Low, not a true vuln

- The hardcoded default admin (`thesuper2021@gmail.com`, line 4) is **configuration**, overridable by `ADMIN_EMAILS`, not a secret.
- Leaking which emails are admins does not bypass any control — access still requires a valid better-auth session for one of those emails. There is no exploit chain; the only uplift is handing an attacker precise phishing/credential-stuffing targets.
- This is leftover debug output, so it should be removed as hygiene — but it does not meet the bar for a Medium security finding.

## 3. The fix

```js
if (!user || !ADMIN_EMAILS.has(user.email)) {
  return res.status(403).json({ error: 'Forbidden' })
}
```

Drop the `debug` field entirely. If you want diagnostics, log them server-side instead of returning them to the client:

```js
if (!user || !ADMIN_EMAILS.has(user.email)) {
  logInfo('admin.forbidden', { got: user?.email || null })
  return res.status(403).json({ error: 'Forbidden' })
}
```

## 4. Acceptance criteria

- [ ] A forbidden/unauthenticated request to any admin route returns `{ error: 'Forbidden' }` with **no** `debug`/`allowed` field.
- [ ] Admin routes still work for valid admin sessions (no regression).

## 5. Workflow reminders (CLAUDE.md)

- Branch first: `git checkout -b fix/admin-allowlist-disclosure`. Never commit to `main`.
- Append to `app_log/progress.md` after the change; commit, then stop and notify for testing before any push to `main`.
