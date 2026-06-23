# SEO Full Audit — slidr.cloud

**Date:** 2026-06-23
**URL audited:** https://slidr.cloud (homepage)
**Method:** LLM-first analysis + bundled evidence scripts (fetch/parse, robots, social_meta, security_headers, redirect, sitemap, raw curl content-type verification)
**Overall:** ~38/100 — **Poor** (driven almost entirely by client-side rendering + missing crawl infrastructure)

---

## Executive Summary

Slidr is a **client-side-rendered React/Vite SPA**. The HTML delivered to crawlers is an empty shell: **4 words, no H1, no images, no in-body links, no structured data**. All real content is injected by JavaScript after load. Google can render JS but does so on a delayed, best-effort basis; **most AI/LLM crawlers, social scrapers, and Bing render little or no JS**, so to them the site is effectively blank.

Compounding this, **robots.txt, sitemap.xml, and llms.txt do not actually exist** — the SPA's catch-all route returns `index.html` (HTTP 200, `text/html`) for every unknown path. Scripts that reported these as "found (200)" were parsing the HTML shell, a false positive confirmed via direct `curl`.

The two highest-leverage fixes: (1) add **prerendering / static meta + structured data** for crawlers, and (2) **serve real robots.txt + sitemap.xml** as static files.

---

## Findings

| # | Finding | Severity | Evidence | Impact |
|---|---------|----------|----------|--------|
| 1 | Content is JS-rendered; raw HTML has word_count=4, `h1: []`, `images: []`, no body links | 🔴 Critical | `parse_html.py` output | Non-JS crawlers (LLMs, social, Bing) see an empty page; weak indexing/ranking |
| 2 | No real robots.txt — `/robots.txt` returns `text/html` SPA shell | 🔴 Critical | `curl` HTTP 200 `type=text/html`, body = `<!DOCTYPE html>` | No crawl directives honored; no sitemap pointer |
| 3 | No real sitemap.xml — `/sitemap.xml` returns SPA shell, fails XML parse | 🔴 Critical | `curl` content-type html; `sitemap_checker` "not well-formed" | No URL discovery aid for crawlers |
| 4 | No meta description | 🔴 Critical | `meta_description: null` | No SERP snippet control; lower CTR |
| 5 | No Open Graph / Twitter Card tags (0/100) | 🔴 Critical | `social_meta.py` Score 0/100 | Link shares on TikTok/X/Discord/iMessage show no title/image/desc |
| 6 | No structured data (JSON-LD) | ⚠️ Warning | `schema: []` | No rich results / weak entity understanding (SoftwareApplication/Organization candidates) |
| 7 | No canonical tag | ⚠️ Warning | `canonical: null` | Duplicate-URL risk (www/non-www, query params) |
| 8 | llms.txt absent (catch-all shell) | ⚠️ Warning | `curl` html content-type | Missed GEO/AI-search opportunity |
| 9 | 11 AI crawlers unmanaged (no robots policy) | ℹ️ Info | `robots_checker.py` | Acceptable for growth (allow), but currently by accident, not intent |
| 10 | Security headers 45/100: missing CSP, X-Frame-Options, X-Content-Type-Options, Referrer-Policy, Permissions-Policy | ⚠️ Warning | `security_headers.py` | XSS/clickjacking exposure; minor trust signal |
| 11 | HSTS present but missing `includeSubDomains` | ℹ️ Info | `security_headers.py` | Subdomains not force-HTTPS |
| 12 | Favicon path contains a space: `slidr logo.png` | ℹ️ Info | `favicon` field | Fragile URL; rename to `slidr-logo.png` |

### Passing / Good
- ✅ Title present and well-formed: "Slidr — TikTok Slideshow Automation" (34 chars)
- ✅ HTTPS enforced; HSTS `max-age=63072000`
- ✅ Clean response: 0 redirect hops, ~90ms TTFB to homepage
- ✅ `lang="en"`, `charset=UTF-8`, responsive viewport set
- ✅ `preconnect` to Google Fonts present

---

## Category Scores (guidance)

| Category | Weight | Score | Notes |
|----------|--------|-------|-------|
| Technical SEO | 25% | 35 | SPA render dependency, no robots/sitemap |
| Content Quality | 20% | 20 | No crawlable content in HTML |
| On-Page SEO | 15% | 40 | Good title; no meta desc, no H1 in HTML |
| Schema | 15% | 0 | None present |
| Performance (CWV) | 10% | n/a | PageSpeed API rate-limited (see Limitations) |
| Image Optimization | 10% | n/a | No `<img>` in raw HTML to assess |
| AI Search (GEO) | 5% | 15 | No llms.txt, content invisible to LLM crawlers |

---

## Environment Limitations
- **PageSpeed Insights / Core Web Vitals not collected** — Google API rate-limited after retries. CWV (LCP/INP/CLS) remains **unknown**; re-run `pagespeed.py` with an API key or after a cooldown.
- Image and internal-link audits are not meaningful against the empty SPA shell; re-run against a prerendered version once available. Confidence for these categories: *Hypothesis*.

---

## Confidence
- Findings 1–5, 7, 10–12: **Confirmed** (direct evidence).
- Finding 6, 8: **Confirmed absent** in raw HTML; JS may inject some — treat as *Likely*.
- CWV / images / internal links: **Unknown** (see Limitations).
