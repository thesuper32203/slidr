import { useEffect } from 'react'
import { Head } from 'vite-react-ssg'

const SITE = 'https://slidr.cloud'

// react-helmet-async (wrapped by vite-react-ssg's <Head>) does not reliably
// reconcile the prerendered <head> on client-side soft navigation, so the tab
// title / canonical / JSON-LD go stale after a <Link> click. This runs only in
// the browser (never during the Node prerender pass) and imperatively syncs the
// head on every route change, guaranteeing it matches the active page.
function upsertMeta(selector, attr, key, content) {
  let el = document.head.querySelector(selector)
  if (!el) {
    el = document.createElement('meta')
    el.setAttribute(attr, key)
    document.head.appendChild(el)
  }
  el.setAttribute('content', content)
}

function syncHead({ title, description, url, ogType, jsonLd }) {
  document.title = title

  let canonical = document.head.querySelector('link[rel="canonical"]')
  if (!canonical) {
    canonical = document.createElement('link')
    canonical.setAttribute('rel', 'canonical')
    document.head.appendChild(canonical)
  }
  canonical.setAttribute('href', url)

  upsertMeta('meta[name="description"]', 'name', 'description', description)
  upsertMeta('meta[property="og:type"]', 'property', 'og:type', ogType)
  upsertMeta('meta[property="og:title"]', 'property', 'og:title', title)
  upsertMeta('meta[property="og:description"]', 'property', 'og:description', description)
  upsertMeta('meta[property="og:url"]', 'property', 'og:url', url)
  upsertMeta('meta[name="twitter:title"]', 'name', 'twitter:title', title)
  upsertMeta('meta[name="twitter:description"]', 'name', 'twitter:description', description)

  let ld = document.head.querySelector('script[type="application/ld+json"]')
  if (jsonLd) {
    if (!ld) {
      ld = document.createElement('script')
      ld.setAttribute('type', 'application/ld+json')
      document.head.appendChild(ld)
    }
    ld.textContent = JSON.stringify(jsonLd)
  } else if (ld) {
    ld.remove()
  }
}

// Per-page SEO head for prerendered pages: unique title/description, canonical,
// Open Graph/Twitter, and optional JSON-LD. index.html holds only invariant tags
// + a fallback title for the app shell; each route owns its own SEO here.
export default function SeoHead({ title, description, path, jsonLd, ogType = 'article' }) {
  const url = `${SITE}${path}`
  const jsonLdStr = jsonLd ? JSON.stringify(jsonLd) : null
  useEffect(() => {
    syncHead({ title, description, url, ogType, jsonLd })
    // jsonLdStr keeps the dep array primitive; jsonLd is re-derived inside.
  }, [title, description, url, ogType, jsonLdStr])
  return (
    <Head>
      <title>{title}</title>
      <meta name="description" content={description} />
      <link rel="canonical" href={url} />
      <meta property="og:type" content={ogType} />
      <meta property="og:site_name" content="Slidr" />
      <meta property="og:image" content={`${SITE}/slidr-logo.png`} />
      <meta name="twitter:image" content={`${SITE}/slidr-logo.png`} />
      <meta property="og:title" content={title} />
      <meta property="og:description" content={description} />
      <meta property="og:url" content={url} />
      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:title" content={title} />
      <meta name="twitter:description" content={description} />
      {jsonLd && (
        <script type="application/ld+json">{JSON.stringify(jsonLd)}</script>
      )}
    </Head>
  )
}

// Build an Article JSON-LD object. No FAQPage/HowTo schema by design
// (Google restricted those rich results) — answer text only.
export function articleJsonLd({ title, description, path, datePublished, type = 'Article' }) {
  return {
    '@context': 'https://schema.org',
    '@type': type,
    headline: title,
    description,
    mainEntityOfPage: { '@type': 'WebPage', '@id': `${SITE}${path}` },
    author: { '@type': 'Organization', name: 'Slidr' },
    publisher: {
      '@type': 'Organization',
      name: 'Slidr',
      logo: { '@type': 'ImageObject', url: `${SITE}/slidr-logo.png` },
    },
    datePublished,
    dateModified: datePublished,
  }
}
