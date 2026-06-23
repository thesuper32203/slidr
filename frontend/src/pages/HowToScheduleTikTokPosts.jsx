import { Link } from 'react-router-dom'
import ContentLayout from '../components/ContentLayout'

const toc = [
  { id: 'answer', label: 'Quick answer' },
  { id: 'why', label: 'Why schedule' },
  { id: 'steps', label: 'How to schedule' },
  { id: 'draft', label: 'Draft vs public' },
]

export default function HowToScheduleTikTokPosts() {
  return (
    <ContentLayout
      title="How to Schedule TikTok Posts (Auto-Post Guide) | Slidr"
      description="You can schedule TikTok posts to publish automatically at set dates and times. Here's how to batch and auto-post slideshows with Slidr, including draft vs public options."
      path="/how-to-schedule-tiktok-posts"
      datePublished="2026-06-23"
      heading="How to schedule TikTok posts"
      intro="Batch your slideshows once and let them post automatically on the dates and times you choose."
      toc={toc}
    >
      <p className="legal__intro">
        You can schedule TikTok posts to publish automatically at a chosen date and time using a
        tool connected to TikTok's Content Posting API. With Slidr you build your slideshows, assign
        each one a date and time, choose draft or public, and they post themselves — no need to be
        online at the moment of publishing.
      </p>

      <div className="legal__note">
        <p>Scheduling lets you sit down once, prepare a week (or month) of slideshows, and keep a
        consistent posting cadence without daily manual uploads.</p>
      </div>

      <section id="why">
        <span className="legal__num">01</span>
        <h2>Why schedule instead of posting manually</h2>
        <p>Consistency is the single biggest lever on TikTok reach, and posting by hand every day
        is what most creators drop first. Batching removes the daily friction: you do the creative
        work in one focused session, then the posts go out on their own at the times your audience
        is most active.</p>
      </section>

      <section id="steps">
        <span className="legal__num">02</span>
        <h2>How to schedule a slideshow with Slidr</h2>
        <ul>
          <li><b>Connect TikTok</b> — link your account once so Slidr can post on your behalf.</li>
          <li><b>Build the slideshow</b> — pick photos and captions; see <Link to="/how-to-make-a-tiktok-slideshow">how to make a slideshow</Link>.</li>
          <li><b>Set a date and time</b> — assign each post its own slot from the schedule view.</li>
          <li><b>Choose draft or public</b> — publish live or send to your TikTok drafts for review.</li>
          <li><b>Let it run</b> — Slidr posts automatically at each scheduled time.</li>
        </ul>
      </section>

      <section id="draft">
        <span className="legal__num">03</span>
        <h2>Draft vs public posting</h2>
        <p><b>Public</b> posts go live on your profile at the scheduled time and can add music
        automatically. <b>Draft</b> posts land in your TikTok inbox so you can review, tweak the
        caption, and publish manually from the app. Drafts always work; public auto-posting
        requires TikTok's Content Posting API approval on the account.</p>
        <p>Need formats to fill your schedule? Start from <Link to="/tiktok-photo-slideshow-ideas">these
        slideshow ideas</Link>.</p>
      </section>
    </ContentLayout>
  )
}
