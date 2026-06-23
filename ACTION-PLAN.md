# SEO Action Plan — slidr.cloud

Prioritized by impact ÷ effort. Stack: React + Vite (Vercel) + Express (Railway).

## P0 — Critical (this week)

### 1. Make the homepage crawlable (fix SPA render dependency)
**Problem:** Crawlers get a 4-word empty shell.
**Fix (pick one):**
- **Best:** Add prerendering for marketing routes. Use `vite-plugin-prerender`/`prerender` or Vercel's prerendering, or move the landing page to a static pre-rendered HTML with full content baked in.
- **Minimum viable:** Hard-code the critical SEO tags + visible hero copy + a JSON-LD block directly into `index.html` `<head>`/`<body>` so they exist pre-JS.
**Effort:** M–L · **Impact:** Very High

### 2. Add real robots.txt (static file)
Place `public/robots.txt` so Vite serves it as a static asset (not the SPA fallback):
```
User-agent: *
Allow: /
Sitemap: https://slidr.cloud/sitemap.xml
```
Verify: `curl -I https://slidr.cloud/robots.txt` returns `content-type: text/plain`.
**Effort:** S · **Impact:** High

### 3. Add real sitemap.xml (static file)
Add `public/sitemap.xml` listing the public marketing/app URLs. Verify it returns `application/xml`, not the HTML shell.
**Effort:** S · **Impact:** High

### 4. Add meta description + Open Graph + Twitter Card to index.html
```html
<meta name="description" content="Automate TikTok photo slideshows — generate, caption, and schedule slideshow posts in minutes.">
<link rel="canonical" href="https://slidr.cloud/">
<meta property="og:title" content="Slidr — TikTok Slideshow Automation">
<meta property="og:description" content="Automate TikTok photo slideshows...">
<meta property="og:image" content="https://slidr.cloud/og-image.png">
<meta property="og:url" content="https://slidr.cloud/">
<meta property="og:type" content="website">
<meta name="twitter:card" content="summary_large_image">
```
Create a 1200×630 `og-image.png`. **Effort:** S · **Impact:** High (social CTR + SERP)

## P1 — High (this month)

### 5. Add JSON-LD structured data (in index.html)
`SoftwareApplication` (or `Product`) + `Organization`. JSON-LD only, no FAQPage/HowTo.
**Effort:** S · **Impact:** Medium

### 6. Add security headers (Vercel `vercel.json` `headers` / Railway)
`Content-Security-Policy`, `X-Frame-Options: SAMEORIGIN`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy: camera=(), microphone=(), geolocation=()`. Add `includeSubDomains` to HSTS.
**Effort:** S · **Impact:** Medium

### 7. Add llms.txt (static) for AI search
`public/llms.txt` with title, one-line description, and links to key pages. **Effort:** S · **Impact:** Low–Medium

## P2 — Polish

### 8. Rename favicon `slidr logo.png` → `slidr-logo.png` (no spaces); update reference. **Effort:** S
### 9. Re-run Core Web Vitals once PageSpeed cooldown passes (add API key). Optimize LCP/INP if needed. **Effort:** S–M

---

## Verification checklist (after deploy)
- [ ] `curl https://slidr.cloud/robots.txt` → `text/plain` with Sitemap line
- [ ] `curl https://slidr.cloud/sitemap.xml` → valid XML (`application/xml`)
- [ ] `curl -s https://slidr.cloud | grep -c "og:title\|description"` → tags present in raw HTML
- [ ] Rich Results Test passes for JSON-LD
- [ ] Social debugger (X/Facebook) shows title + image
- [ ] Re-run this audit; raw `word_count` > 200 and `h1` non-empty
