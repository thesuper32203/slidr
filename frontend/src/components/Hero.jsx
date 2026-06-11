import { Link } from 'react-router-dom'

const phones = [
  { tone: '2', lift: '', slide: 1, hook: <>Morning routine<br />that <em>actually</em> works</>, body: 'Swipe for the full breakdown →' },
  { tone: '1', lift: 'phone--lift', slide: 2, hook: <>Step 1 — <em>Upload</em><br />your photos</>, body: 'Drag, drop, organize into collections' },
  { tone: '5', lift: 'phone--lift-lg', slide: 3, hook: <><em>AI writes</em> your<br />hook, body, CTA</>, body: 'One prompt, five slides done' },
  { tone: '3', lift: 'phone--lift', slide: 4, hook: <>Render in<br /><em>seconds</em></>, body: 'No editing software needed' },
  { tone: '4', lift: '', slide: 5, hook: <>Post every<br />day on <em>autopilot</em></>, body: 'Download → TikTok → done' },
]

function Phone({ tone, lift, slide, hook, body }) {
  const total = 5
  return (
    <div className={`phone ${lift}`}>
      <div className="phone__screen">
        <div className="ph-photo" data-tone={tone} data-label="photo" />
        <div className="ph-grad" />
        <div className="ph-top">
          <span className="ph-count">{slide} / {total}</span>
          <div className="ph-dots">
            {Array.from({ length: total }, (_, i) => (
              <span key={i} className={i + 1 === slide ? 'on' : ''} />
            ))}
          </div>
        </div>
        <div className="ph-caption">
          <div className="hook">{hook}</div>
          <div className="body">{body}</div>
        </div>
        <div className="ph-rail"><i /><i /><i /></div>
        <div className="ph-bottom"><span className="av" />@creator</div>
      </div>
    </div>
  )
}

export default function Hero() {
  return (
    <section className="hero">
      <div className="hero__inner">
        <div className="tag"><span className="dot" />Built for AI-native creators</div>
        <h1>Your TikTok content<br />engine, <span className="hl">on autopilot</span></h1>
        <p className="hero__sub">Pick your photos, write your captions, and Slidr renders finished slideshows ready to post.</p>
        <div className="hero__cta">
          <Link className="btn btn--primary" to="/onboarding">Start free</Link>
          <a className="btn btn--ghost" href="#how">See how it works</a>
        </div>
      </div>
      <div className="phones">
        {phones.map((p) => <Phone key={p.slide} {...p} />)}
      </div>
    </section>
  )
}
