import { Link } from 'react-router-dom'
import ContentLayout from '../../components/ContentLayout'
import { postBySlug } from '../../content/blogPosts'

const post = postBySlug('how-many-photos-tiktok-slideshow')

export default function HowManyPhotos() {
  return (
    <ContentLayout
      title={`${post.title} | Slidr`}
      description={post.description}
      path={`/blog/${post.slug}`}
      datePublished={post.date}
      articleType="BlogPosting"
      eyebrow="Blog"
      heading="How many photos should a TikTok slideshow have?"
      intro="The short answer, plus how to choose for your specific format."
    >
      <p className="legal__intro">
        Most TikTok slideshows perform best with <b>6 to 10 photos</b>. Fewer than four
        often feels thin and gives viewers no reason to keep swiping; more than about twelve
        tends to lose people before the payoff, which drops your watch-through and reach. Six
        to ten is enough to tell a complete story while keeping momentum.
      </p>

      <section>
        <span className="legal__num">01</span>
        <h2>Why too few hurts</h2>
        <p>With only two or three slides there's no build — viewers reach the end before they're
        invested, and the post reads as low-effort. If you only have a couple of strong images,
        consider a single-image post or a short video instead.</p>
      </section>

      <section>
        <span className="legal__num">02</span>
        <h2>Why too many hurts</h2>
        <p>Past roughly a dozen slides, completion rate falls. TikTok rewards posts people finish,
        so a tighter slideshow that everyone swipes through often out-performs a longer one that
        loses half its viewers midway.</p>
      </section>

      <section>
        <span className="legal__num">03</span>
        <h2>Pick by format</h2>
        <ul>
          <li><b>Listicle</b> — match slides to list length (a "5 tips" post = ~6 slides with a hook).</li>
          <li><b>Before/after</b> — can work in as few as 4–6 if each slide earns its place.</li>
          <li><b>Story / day-in-the-life</b> — 8–10 keeps the arc without dragging.</li>
        </ul>
        <p>New to this? Start with <Link to="/how-to-make-a-tiktok-slideshow">how to make a TikTok
        slideshow</Link>, or browse <Link to="/tiktok-photo-slideshow-ideas">slideshow ideas</Link>
        to pick a format first.</p>
      </section>
    </ContentLayout>
  )
}
