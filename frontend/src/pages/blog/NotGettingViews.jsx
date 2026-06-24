import { Link } from 'react-router-dom'
import ContentLayout from '../../components/ContentLayout'
import { postBySlug } from '../../content/blogPosts'

const post = postBySlug('tiktok-slideshow-not-getting-views')

export default function NotGettingViews() {
  return (
    <ContentLayout
      title={`${post.title} | Slidr`}
      description={post.description}
      path={`/blog/${post.slug}`}
      datePublished={post.date}
      articleType="BlogPosting"
      eyebrow="Blog"
      heading="Why your TikTok slideshow isn't getting views"
      intro="The four most common reasons slideshows flop — and the fix for each."
    >
      <p className="legal__intro">
        TikTok slideshows usually underperform for one of four reasons: a weak first slide that
        doesn't earn the swipe, no trending sound, too much text per slide, or posting
        inconsistently. Fixing the hook and adding a trending sound are the two changes that move
        the needle fastest.
      </p>

      <section>
        <span className="legal__num">01</span>
        <h2>Weak first slide</h2>
        <p>Slide one is your entire pitch. If it doesn't create curiosity or promise a payoff,
        viewers scroll past and the post never gets distribution. Rewrite the hook before anything
        else — see <Link to="/tiktok-photo-slideshow-ideas">hook templates</Link>.</p>
      </section>

      <section>
        <span className="legal__num">02</span>
        <h2>No trending sound</h2>
        <p>Silent or off-trend slideshows get less reach. Add a sound that's currently performing;
        it signals relevance to the algorithm and keeps viewers watching. See <Link to="/blog/how-to-add-music-to-tiktok-slideshow">how to add music</Link>.</p>
      </section>

      <section>
        <span className="legal__num">03</span>
        <h2>Too much text</h2>
        <p>One idea per slide. Paragraphs make viewers bounce; short, punchy captions are
        readable in the moment it takes to swipe. If a slide needs explaining, split it in two.</p>
      </section>

      <section>
        <span className="legal__num">04</span>
        <h2>Inconsistent posting</h2>
        <p>One post rarely breaks out. Volume and consistency give the algorithm more chances and
        compound over time. Batch a week of slideshows and <Link to="/how-to-schedule-tiktok-posts">schedule
        them</Link> so cadence isn't dependent on motivation.</p>
      </section>
    </ContentLayout>
  )
}
