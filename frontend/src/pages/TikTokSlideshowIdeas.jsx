import { Link } from 'react-router-dom'
import ContentLayout from '../components/ContentLayout'

const toc = [
  { id: 'answer', label: 'Quick answer' },
  { id: 'ideas', label: '12 ideas' },
  { id: 'hooks', label: 'Hook templates' },
]

export default function TikTokSlideshowIdeas() {
  return (
    <ContentLayout
      title="12 TikTok Photo Slideshow Ideas That Get Views | Slidr"
      description="The best TikTok slideshow ideas: before/after transformations, listicles, day-in-the-life, outfit grids, tips carousels, and more — with hook templates that earn swipes."
      path="/tiktok-photo-slideshow-ideas"
      datePublished="2026-06-23"
      heading="TikTok photo slideshow ideas"
      intro="Proven slideshow formats and hook templates you can copy for your next post."
      toc={toc}
    >
      <p className="legal__intro">
        The TikTok slideshow formats that consistently get views are before/after transformations,
        numbered listicles, day-in-the-life sequences, outfit or product grids, "things I wish I
        knew" tip carousels, and behind-the-scenes reveals. Each works because it sets up a promise
        on slide one and pays it off as viewers swipe.
      </p>

      <section id="ideas">
        <span className="legal__num">01</span>
        <h2>12 slideshow ideas that perform</h2>
        <ul>
          <li><b>Before / after</b> — transformation in two halves; the gap is the hook.</li>
          <li><b>Numbered listicle</b> — "5 X you need" — one item per slide.</li>
          <li><b>Day in the life</b> — a sequence of moments with time stamps.</li>
          <li><b>Things I wish I knew</b> — lessons or tips, one per slide.</li>
          <li><b>Outfit / product grid</b> — show variations, end with the favorite.</li>
          <li><b>Tier list / ranking</b> — rank options, save the top pick for last.</li>
          <li><b>This vs that</b> — comparison that ends on a recommendation.</li>
          <li><b>Behind the scenes</b> — the messy reality behind a polished result.</li>
          <li><b>Mini tutorial</b> — steps as slides (no HowTo markup needed — just text).</li>
          <li><b>Mistakes to avoid</b> — each slide a pitfall and the fix.</li>
          <li><b>Quote / caption series</b> — text-forward slides on a theme.</li>
          <li><b>Roundup</b> — "X under $Y" or "best X of the month".</li>
        </ul>
      </section>

      <section id="hooks">
        <span className="legal__num">02</span>
        <h2>Hook templates for slide one</h2>
        <ul>
          <li>"I wish someone told me this before I started ___."</li>
          <li>"___ that nobody talks about."</li>
          <li>"POV: you finally ___."</li>
          <li>"Save this before it's gone."</li>
          <li>"___ ranked from worst to best."</li>
        </ul>
        <p>Pick a format, drop in a hook, and build the slides. <Link to="/how-to-make-a-tiktok-slideshow">
        How to make a TikTok slideshow</Link> walks through turning these into a finished post, and
        Slidr can <Link to="/how-to-schedule-tiktok-posts">schedule a week of them</Link> at once.</p>
      </section>
    </ContentLayout>
  )
}
