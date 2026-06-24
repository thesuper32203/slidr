import { Link } from 'react-router-dom'
import ContentLayout from '../../components/ContentLayout'
import { postBySlug } from '../../content/blogPosts'

const post = postBySlug('how-to-add-music-to-tiktok-slideshow')

export default function AddMusic() {
  return (
    <ContentLayout
      title={`${post.title} | Slidr`}
      description={post.description}
      path={`/blog/${post.slug}`}
      datePublished={post.date}
      articleType="BlogPosting"
      eyebrow="Blog"
      heading="How to add music to a TikTok slideshow"
      intro="Two ways to do it, and when to use each."
    >
      <p className="legal__intro">
        To add music to a TikTok slideshow, either pick a trending sound in the TikTok editor
        before you post, or — for public posts published through a tool like Slidr — let auto-add
        music apply a track for you. Choosing the sound yourself gives you control over trend-fit;
        auto-music is faster when you're posting at volume.
      </p>

      <section>
        <span className="legal__num">01</span>
        <h2>Option 1: pick a trending sound in TikTok</h2>
        <p>Upload your slides, tap to add a sound, and browse TikTok's trending audio. Choosing the
        track yourself is the best way to match a sound that's performing right now, which helps
        reach. This works for both manual posts and slideshows you've sent to your TikTok drafts.</p>
      </section>

      <section>
        <span className="legal__num">02</span>
        <h2>Option 2: auto-add music on public posts</h2>
        <p>When you publish a <Link to="/how-to-schedule-tiktok-posts">scheduled public post</Link>
        through Slidr, music can be added automatically at publish time — useful when you're posting
        a batch and don't want to touch each one. Drafts skip this so you can choose the sound by
        hand before publishing.</p>
      </section>

      <section>
        <span className="legal__num">03</span>
        <h2>Which should you use?</h2>
        <p>Hand-pick the sound when trend-fit matters most (most growth content). Use auto-music
        when speed and consistency matter more than matching a specific track. Either way, don't
        post silent — <Link to="/blog/tiktok-slideshow-not-getting-views">missing audio is a common
        reason slideshows underperform</Link>.</p>
      </section>
    </ContentLayout>
  )
}
