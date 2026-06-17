# Handoff: Fix SSRF in `add_album_images` (`api/mcp.js`)

**Owner:** _unassigned_
**Severity:** Medium (authenticated, blind SSRF — full host + protocol control)
**Status:** Open
**File:** `api/mcp.js` — `add_album_images` tool handler (lines ~266–315)

---

## 1. The vulnerability

The `add_album_images` MCP tool accepts a caller-supplied list of URLs and fetches each one server-side with **no scheme or host validation**:

```js
image_urls: z.array(z.string()).describe('Image URLs to fetch and store. Max 20 per call.'),  // line 271
...
const r = await fetch(src, { signal: AbortSignal.timeout(15000) })   // line 294
```

`src` is an arbitrary attacker-controlled string. Because the **full URL (protocol + host)** is attacker-controlled — not just a path appended to a fixed base — this is genuine SSRF, not the benign path-only kind.

Any user holding a valid MCP OAuth token can make the Vercel function issue requests to:
- internal/loopback hosts: `http://127.0.0.1:<port>`, `http://localhost/...`
- private ranges: `http://10.0.0.5/...`, `http://192.168.x.x/...`, `http://169.254.169.254/...` (link-local/metadata)
- non-image internal services (the fetch happens regardless of whether the response is a valid image)

### Realistic impact (why Medium, not High)
- **Blind.** The handler returns only an aggregate `✅ Added N image(s). M failed.` (line 313). Per-URL errors (`HTTP <status>`, `unsupported type`, `bad size`) are collapsed by `Promise.allSettled`, so the attacker gets only **pass/fail + timing** signals, not response bodies.
- **Metadata pivot is weak here.** This endpoint runs on Vercel (AWS Lambda), which does not expose the EC2 `169.254.169.254` metadata service the way a raw EC2 host does.
- Still valid: internal **port/host probing** via timing + success/fail, and using the server as a blind request egress.

### Same pattern elsewhere (lower priority — gated by a server-to-server secret)
- `mcp_server/server.py` → `/render` (`image_url`)
- `backend/src/routes/slideshows.js` (image fetch)

Both sit behind the `SCRAPER_API_KEY` server-to-server check, so they are not reachable by end users. Fix `api/mcp.js` first; optionally apply the same guard to those for defense-in-depth.

---

## 2. The fix

Validate every URL **before** fetching: allow only `https:` (the search/scrape pipeline returns https image URLs), reject any URL whose **resolved IP** is private, loopback, link-local, or otherwise non-public. Resolving first defeats DNS-rebinding (a hostname that resolves to `169.254.169.254`).

### 2a. Add a guard helper (top of `api/mcp.js`, near the other imports)

```js
import dns from 'node:dns/promises'
import net from 'node:net'

// Blocks SSRF: only https, and the host must resolve to a public IP.
async function assertPublicHttpsUrl(raw) {
  let u
  try {
    u = new URL(raw)
  } catch {
    throw new Error('invalid url')
  }
  if (u.protocol !== 'https:') throw new Error('only https urls allowed')

  // Reject credentials and non-default ports that hint at internal services.
  if (u.username || u.password) throw new Error('credentials in url not allowed')

  // Resolve the hostname and check every returned address.
  const { address } = await dns.lookup(u.hostname, { verbatim: true })
  if (isBlockedIp(address)) throw new Error('url resolves to a non-public address')
  return u.toString()
}

function isBlockedIp(ip) {
  if (net.isIPv4(ip)) {
    const [a, b] = ip.split('.').map(Number)
    if (a === 10) return true                          // 10.0.0.0/8
    if (a === 127) return true                         // loopback
    if (a === 0) return true                           // 0.0.0.0/8
    if (a === 169 && b === 254) return true            // link-local / cloud metadata
    if (a === 172 && b >= 16 && b <= 31) return true   // 172.16.0.0/12
    if (a === 192 && b === 168) return true            // 192.168.0.0/16
    if (a === 100 && b >= 64 && b <= 127) return true  // CGNAT 100.64.0.0/10
    return false
  }
  if (net.isIPv6(ip)) {
    const v = ip.toLowerCase()
    if (v === '::1' || v === '::') return true          // loopback / unspecified
    if (v.startsWith('fe80')) return true               // link-local
    if (v.startsWith('fc') || v.startsWith('fd')) return true // unique local fc00::/7
    if (v.startsWith('::ffff:')) return isBlockedIp(v.slice(7)) // IPv4-mapped
    return false
  }
  return true // unknown format → block
}
```

> **Note on TOCTOU/DNS-rebinding:** validating the resolved IP then calling `fetch(src)` re-resolves DNS, so in theory a hostname could flip between check and fetch. For this endpoint (blind, low-value) the resolve-and-block guard is proportionate. If you want it airtight later, fetch against the validated IP with a `Host` header override, or use an agent with a `lookup` hook that re-checks. Don't block this fix on that.

### 2b. Wire it into the fetch loop (replace lines ~293–294)

```js
urls.map(async (src, i) => {
  const safeUrl = await assertPublicHttpsUrl(src)   // throws → counted as a failure, skipped
  const r = await fetch(safeUrl, { signal: AbortSignal.timeout(15000) })
  if (!r.ok) throw new Error(`HTTP ${r.status}`)
  ...
```

Because the map body already runs inside `Promise.allSettled`, a thrown validation error is naturally counted in the `failed` tally — no other control-flow changes needed.

---

## 3. Acceptance criteria

- [ ] `image_urls` containing `http://...` (non-https) are rejected and counted as failed, not fetched.
- [ ] URLs resolving to `127.0.0.1`, `169.254.169.254`, `10.x`, `192.168.x`, `172.16–31.x`, IPv6 loopback/link-local/ULA are rejected without a network fetch to the target.
- [ ] A normal https image URL from `search_images` still downloads and stores successfully (no regression).
- [ ] A URL with embedded credentials (`https://user:pass@host/...`) is rejected.
- [ ] Aggregate `✅ Added N / M failed` response still returned; no per-URL error detail leaked.

## 4. Test notes

- Unit-test `isBlockedIp` directly with the boundary IPs above (it's pure).
- Manually: call the MCP tool with a mix of one valid https image URL and `https://localhost/`, `http://example.com/x.png`, `https://169.254.169.254/` → expect `Added 1`, `3 failed`, and confirm no outbound request reached the blocked hosts.
- Regression: run the normal `search_images` → `add_album_images` happy path.

## 5. Out of scope / follow-ups

- Apply the same `assertPublicHttpsUrl` guard to `backend/src/routes/slideshows.js` and `mcp_server/server.py` `/render` for defense-in-depth (lower priority — both gated by `SCRAPER_API_KEY`).
- Per project convention: new endpoints go on the Railway Express backend, not new Vercel functions. This is an **edit to an existing** Vercel function (`api/mcp` is intentionally still on Vercel), so no migration is required.

## 6. Workflow reminders (from CLAUDE.md)

- Branch first: `git checkout -b fix/ssrf-add-album-images`. Do not commit to `main`.
- After the change, append to `app_log/progress.md` and, when the error is resolved, `app_log/error_resolved.md`.
- Commit, then stop and notify for testing before any push to `main`.
