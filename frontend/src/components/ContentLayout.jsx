import { Link } from 'react-router-dom'
import Navbar from './Navbar'
import Footer from './Footer'
import SeoHead, { articleJsonLd, breadcrumbJsonLd } from './SeoHead'

// Shared shell for prerendered answer-first content pages: SEO head (Article +
// BreadcrumbList JSON-LD), a legal-style hero with breadcrumbs, the article
// body, and the footer. `toc` is an optional list of {id, label} for the aside.
export default function ContentLayout({
  title, description, path, datePublished, articleType = 'Article',
  eyebrow = 'Guide', heading, intro, toc, children,
}) {
  const crumbs = [{ name: 'Home', path: '/' }]
  if (path.startsWith('/blog/')) crumbs.push({ name: 'Blog', path: '/blog' })
  crumbs.push({ name: heading, path })

  return (
    <>
      <SeoHead
        title={title}
        description={description}
        path={path}
        jsonLd={[
          articleJsonLd({ title, description, path, datePublished, type: articleType }),
          breadcrumbJsonLd(crumbs),
        ]}
      />
      <Navbar />

      <section className="legal-hero">
        <div className="wrap legal-hero__inner">
          <nav className="crumbs" aria-label="Breadcrumb">
            {crumbs.map((c, i) =>
              i < crumbs.length - 1 ? (
                <span key={c.path}>
                  <Link to={c.path}>{c.name}</Link>
                  <span className="crumbs__sep" aria-hidden="true">/</span>
                </span>
              ) : (
                <span key={c.path} aria-current="page">{c.name}</span>
              ),
            )}
          </nav>
          <p className="eyebrow">{eyebrow}</p>
          <h1>{heading}</h1>
          {intro && <p className="legal-hero__meta">{intro}</p>}
        </div>
      </section>

      <div className="wrap">
        <div className="legal__layout">
          {toc?.length > 0 && (
            <aside className="legal__toc">
              <h4>On this page</h4>
              <ul>
                {toc.map((t) => (
                  <li key={t.id}><a href={`#${t.id}`}>{t.label}</a></li>
                ))}
              </ul>
            </aside>
          )}
          <article className="legal__body">{children}</article>
        </div>
      </div>

      <Footer />
    </>
  )
}
