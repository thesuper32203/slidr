# Handoff: Move hardcoded proxy credentials out of source (`mcp_server/_lib/pinterest.py`)

**Owner:** _unassigned_
**Severity:** Low (per owner: proxies are free/publicly-sourced and disposable — rotation is sufficient)
**Status:** Open — low priority
**File:** `mcp_server/_lib/pinterest.py:6-17`

---

## 1. The issue

Ten proxy entries with embedded `user:pass` are hardcoded in committed source (all `ldnyposi` / `jii8r0fnggk6`):

```python
_PROXIES = [
    "38.154.203.95:5863:ldnyposi:jii8r0fnggk6",
    # ... 10 total
]
def _proxy_dict():
    host, port, user, pwd = random.choice(_PROXIES).split(":")
    url = f"http://{user}:{pwd}@{host}:{port}"
```

Anyone with repo/history/image access recovers working proxy credentials.

## 2. Owner decision

Owner assessed these as **free, publicly-sourced, disposable proxies** — not credentials granting access to anything sensitive. Impact is limited to proxy-service abuse on a throwaway account. **Rotation is the accepted remediation; a full history purge is not required.** This handoff exists for completeness and to make the source cleaner.

## 3. Recommended cleanup (low priority)

Move the list to an env var, consumed the same way `_SLEEP` already is in this file:

```python
import os

_PROXIES = [p.strip() for p in os.environ.get("PINSCRAPE_PROXIES", "").split(",") if p.strip()]

def _proxy_dict():
    if not _PROXIES:
        return None  # or skip proxying
    host, port, user, pwd = random.choice(_PROXIES).split(":")
    url = f"http://{user}:{pwd}@{host}:{port}"
    return {"http": url, "https": url}
```

Set `PINSCRAPE_PROXIES` in the Cloud Run service env (comma-separated `host:port:user:pass` entries). Confirm `_proxy_dict()`'s callers handle a `None`/empty return (fall back to a direct request).

## 4. Acceptance criteria

- [ ] No proxy credentials remain in `mcp_server/_lib/pinterest.py`.
- [ ] `PINSCRAPE_PROXIES` set in Cloud Run; scraper still fetches Pinterest results.
- [ ] Empty/missing env var degrades gracefully (no crash).
- [ ] Leaked `ldnyposi` credential rotated on the proxy provider.

## 5. Workflow reminders (CLAUDE.md)

- Branch first (`fix/proxy-creds-env`), update `app_log/progress.md`, commit, notify before pushing to `main`.
- Cloud Run renderer auto-redeploys from the repo on push — set the env var **before** merging so the deploy doesn't break the scraper.
