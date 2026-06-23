import { Link } from 'react-router-dom'
import ContentLayout from '../components/ContentLayout'

const toc = [
  { id: 'answer', label: 'Quick answer' },
  { id: 'steps', label: 'Step-by-step' },
  { id: 'captions', label: 'Writing captions' },
  { id: 'automate', label: 'Automating it' },
  { id: 'mistakes', label: 'Common mistakes' },
]

export default function HowToMakeTikTokSlideshow() {
  return (
    <ContentLayout
      title="How to Make a TikTok Slideshow (Step-by-Step) | Slidr"
      description="To make a TikTok photo slideshow: pick 5–10 photos, add a hook on slide one, write short captions per slide, and post as a photo carousel. Full step-by-step guide."
      path="/how-to-make-a-tiktok-slideshow"
      datePublished="2026-06-23"
      heading="How to make a TikTok slideshow"
      intro="A step-by-step guide to building photo slideshows that perform — from picking images to posting."
      toc={toc}
    >
      <p className="legal__intro">
        A TikTok slideshow is a photo carousel set to music. To make one: choose 5–10 photos
        that tell a story, put a scroll-stopping hook on the first slide, add a short caption to
        each slide, pick a trending sound, and post it as a photo post. The whole thing takes a
        few minutes once your photos and captions are ready.
      </p>

      <div className="legal__note">
        <p><b>The fast version:</b> 1) Gather photos → 2) Hook on slide 1 → 3) One caption per
        slide → 4) Add a sound → 5) Post. Read on for how to do each step well.</p>
      </div>

      <section id="steps">
        <span className="legal__num">01</span>
        <h2>Step-by-step</h2>
        <h3>1. Choose your photos</h3>
        <p>Pick 5–10 images with a clear theme — a transformation, a list, a day-in-the-life, or
        a before/after. Consistent lighting and aspect ratio (vertical 9:16 works best) keeps the
        slideshow feeling intentional rather than random.</p>
        <h3>2. Open with a hook</h3>
        <p>Slide one decides whether people swipe. Use a curiosity gap ("I wish I knew this
        sooner"), a bold claim, or a question. The hook does more for reach than any other slide.</p>
        <h3>3. Add one caption per slide</h3>
        <p>Keep each caption to a single idea. Short, punchy text overlaid on the photo is easier
        to read than a paragraph. Build a little tension so viewers swipe to the next slide.</p>
        <h3>4. Pick a trending sound</h3>
        <p>Slideshows with a popular sound get surfaced more. Browse TikTok's trending audio and
        choose something that matches the pace of your photos.</p>
        <h3>5. Post (or schedule)</h3>
        <p>Publish directly, or schedule it for when your audience is most active. Posting
        consistently matters more than any single post.</p>
      </section>

      <section id="captions">
        <span className="legal__num">02</span>
        <h2>Writing captions that get swipes</h2>
        <p>Structure each slideshow like a story: hook, build, payoff. The first slide promises
        something, the middle slides deliver value or tension, and the last slide pays it off with
        a result, a punchline, or a call to action. Avoid burying the point — TikTok viewers
        decide in under two seconds.</p>
      </section>

      <section id="automate">
        <span className="legal__num">03</span>
        <h2>Automating the whole thing</h2>
        <p>Doing this by hand every day is the bottleneck. <Link to="/">Slidr</Link> turns photos
        and captions into finished, rendered slideshows automatically — you pick the images, write
        (or AI-assist) the captions, and Slidr renders the text onto each slide and can post or
        schedule it to TikTok for you. See <Link to="/how-to-schedule-tiktok-posts">how to schedule
        TikTok posts</Link> to batch a week of content in one sitting.</p>
      </section>

      <section id="mistakes">
        <span className="legal__num">04</span>
        <h2>Common mistakes to avoid</h2>
        <ul>
          <li><b>Weak first slide</b> — no hook means no swipes and no reach.</li>
          <li><b>Too many slides</b> — past ~10, watch-through drops. Tighten it.</li>
          <li><b>Walls of text</b> — one idea per slide beats a paragraph every time.</li>
          <li><b>No sound</b> — silent slideshows get less distribution.</li>
          <li><b>Posting once</b> — consistency compounds; one viral post rarely does.</li>
        </ul>
        <p>Want ideas to start from? See <Link to="/tiktok-photo-slideshow-ideas">TikTok photo
        slideshow ideas</Link>, or compare formats in <Link to="/tiktok-slideshow-vs-video">slideshow
        vs video</Link>.</p>
      </section>
    </ContentLayout>
  )
}
