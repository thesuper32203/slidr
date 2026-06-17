# Handoff: Constant-time HMAC token compare (`backend/src/routes/tiktok-media.js`)

**Owner:** _unassigned_
**Severity:** Informational / hardening (verified **not** a practical vulnerability)
**Status:** Optional — defense-in-depth only
**File:** `backend/src/routes/tiktok-media.js:44`

---

## 1. What was flagged

The HMAC token guarding the public TikTok media-pull endpoint is compared with a plain `!==` on the hex string rather than a constant-time comparison:

```js
if (sig !== signMediaToken(slideId, exp)) {   // line 44
  logError('tiktok.media.bad_sig', { slideId })
  return res.status(403).end()
}
```

## 2. Why this is NOT a real vulnerability (don't block on it)

- **Remote timing attacks against HMAC over a network are theoretical.** Network/TLS/ingress jitter swamps the nanosecond early-exit difference of a string compare by many orders of magnitude. Recovering a 64-hex-char SHA-256 HMAC this way is not practical over the public internet.
- **The token is short-lived and bound to `(slideId, exp)`** (line 40 enforces `exp >= Date.now()`), so even a perfect oracle yields a per-slide, per-expiry signature — not the long-term `BETTER_AUTH_SECRET`.
- **Low-value target:** the token only gates read access to slideshow image bytes that are about to be posted publicly to TikTok. No privilege escalation, no secret exfiltration, no write path.

This falls under the review's "theoretical timing attack" / "lack of hardening" exclusions. It's listed here only so the decision is documented, not because it needs fixing.

## 3. Optional hardening (if you want it anyway)

```js
import { createHmac, timingSafeEqual } from 'node:crypto'

const expected = signMediaToken(slideId, exp)
const a = Buffer.from(sig)
const b = Buffer.from(expected)
if (a.length !== b.length || !timingSafeEqual(a, b)) {
  logError('tiktok.media.bad_sig', { slideId })
  return res.status(403).end()
}
```

`timingSafeEqual` throws on length mismatch, so the explicit length check before it is required.

## 4. Recommendation

Skip unless you're doing a broader crypto-hygiene pass. If you apply it, no behavioral change is expected — same 403 on bad/missing sig, same success path for valid tokens.

## 5. Workflow reminders (CLAUDE.md)

- If you do touch it: branch first (`fix/tiktok-media-constant-time`), update `app_log/progress.md`, commit, notify before pushing to `main`.
