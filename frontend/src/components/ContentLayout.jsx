import Navbar from './Navbar'
import Footer from './Footer'
import SeoHead, { articleJsonLd } from './SeoHead'

// Shared shell for prerendered answer-first content pages: SEO head + Article
// JSON-LD, a legal-style hero, the article body, and the footer. Children are
// the article content; `toc` is an optional list of {id, label} for the aside.
export default function ContentLayout({
  title, description, path, datePublished, articleType = 'Article',
  eyebrow = 'Guide', heading, intro, toc, children,
}) {
  return (
    <>
      <SeoHead
        title={title}
        description={description}
        path={path}
        jsonLd={articleJsonLd({ title, description, path, datePublished, type: articleType })}
      />
      <Navbar />

      <section className="legal-hero">
        <div className="wrap legal-hero__inner">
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
