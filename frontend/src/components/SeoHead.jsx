import { useEffect } from 'react'
import { Head } from 'vite-react-ssg'

const SITE = 'https://slidr.cloud'

// Sitewide entity nodes — emitted on every page so search engines have a stable
// Organization + WebSite to attach pages and brand signals to. Page-specific
// nodes (Article, BreadcrumbList, SoftwareApplication) are merged into the graph.
const BASE_NODES = [
  {
    '@type': 'Organization',
    '@id': `${SITE}/#organization`,
    name: 'Slidr',
    url: `${SITE}/`,
    logo: { '@type': 'ImageObject', url: `${SITE}/slidr-logo.png` },
  },
  {
    '@type': 'WebSite',
    '@id': `${SITE}/#website`,
    name: 'Slidr',
    url: `${SITE}/`,
    publisher: { '@id': `${SITE}/#organization` },
  },
]

// Merge any page node(s) with the base entities into a single JSON-LD @graph.
// Node-level @context is stripped (the graph carries one top-level @context).
function buildGraph(jsonLd) {
  const nodes = jsonLd ? (Array.isArray(jsonLd) ? jsonLd : [jsonLd]) : []
  const clean = nodes.map((n) => {
    const copy = { ...n }
    delete copy['@context']
    return copy
  })
  return { '@context': 'https://schema.org', '@graph': [...BASE_NODES, ...clean] }
}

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

function syncHead({ title, description, url, ogType, graphStr }) {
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
  if (!ld) {
    ld = document.createElement('script')
    ld.setAttribute('type', 'application/ld+json')
    document.head.appendChild(ld)
  }
  ld.textContent = graphStr
}

// Per-page SEO head for prerendered pages: unique title/description, canonical,
// Open Graph/Twitter, and a JSON-LD @graph (sitewide entities + page nodes).
// index.html holds only invariant tags + a fallback title for the app shell.
export default function SeoHead({ title, description, path, jsonLd, ogType = 'article' }) {
  const url = `${SITE}${path}`
  const graphStr = JSON.stringify(buildGraph(jsonLd))
  useEffect(() => {
    syncHead({ title, description, url, ogType, graphStr })
  }, [title, description, url, ogType, graphStr])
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
      <script type="application/ld+json">{graphStr}</script>
    </Head>
  )
}

// Build an Article/BlogPosting node. No FAQPage/HowTo schema by design
// (Google restricted those rich results) — answer text only.
export function articleJsonLd({ title, description, path, datePublished, type = 'Article' }) {
  return {
    '@type': type,
    headline: title,
    description,
    mainEntityOfPage: { '@type': 'WebPage', '@id': `${SITE}${path}` },
    author: { '@id': `${SITE}/#organization` },
    publisher: { '@id': `${SITE}/#organization` },
    datePublished,
    dateModified: datePublished,
  }
}

// Build a BreadcrumbList node from [{ name, path }, ...] in order.
export function breadcrumbJsonLd(items) {
  return {
    '@type': 'BreadcrumbList',
    itemListElement: items.map((it, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: it.name,
      item: `${SITE}${it.path}`,
    })),
  }
}
