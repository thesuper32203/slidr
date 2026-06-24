import { Head } from 'vite-react-ssg'

const SITE = 'https://slidr.cloud'

// Per-page SEO head for prerendered pages: unique title/description, canonical,
// Open Graph/Twitter, and optional JSON-LD. index.html holds only invariant tags
// + a fallback title for the app shell; each route owns its own SEO here.
export default function SeoHead({ title, description, path, jsonLd, ogType = 'article' }) {
  const url = `${SITE}${path}`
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
