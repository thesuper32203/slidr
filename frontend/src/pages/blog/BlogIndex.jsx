import { Link } from 'react-router-dom'
import Navbar from '../../components/Navbar'
import Footer from '../../components/Footer'
import SeoHead from '../../components/SeoHead'
import { POSTS } from '../../content/blogPosts'

export default function BlogIndex() {
  return (
    <>
      <SeoHead
        title="Slidr Blog — TikTok Slideshow Tips & Guides"
        description="Practical, answer-first guides on making TikTok photo slideshows that get views — how many photos to use, fixing low views, adding music, and more."
        path="/blog"
        ogType="website"
      />
      <Navbar />

      <section className="legal-hero">
        <div className="wrap legal-hero__inner">
          <p className="eyebrow">Blog</p>
          <h1>TikTok slideshow tips &amp; guides</h1>
          <p className="legal-hero__meta">Short, practical answers to the questions creators actually ask.</p>
        </div>
      </section>

      <div className="wrap">
        <div className="legal__layout">
          <article className="legal__body">
            {POSTS.map((post) => (
              <section key={post.slug}>
                <h2><Link to={`/blog/${post.slug}`}>{post.title}</Link></h2>
                <p>{post.excerpt}</p>
                <p><Link to={`/blog/${post.slug}`}>Read more →</Link></p>
              </section>
            ))}
          </article>
        </div>
      </div>

      <Footer />
    </>
  )
}
