import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'

const SLIDES = [
  { tone: '2', hook: <>Morning routine<br />that <em>actually</em> works</>, body: 'Swipe for the full breakdown →' },
  { tone: '1', hook: <>Step 1 — <em>Upload</em><br />your photos</>, body: 'Drag, drop, organize into collections' },
  { tone: '5', hook: <><em>AI writes</em> your<br />hook, body, CTA</>, body: 'One prompt, five slides done' },
  { tone: '3', hook: <>Render in<br /><em>seconds</em></>, body: 'No editing software needed' },
  { tone: '4', hook: <>Post every<br />day on <em>autopilot</em></>, body: 'Download → TikTok → done' },
]

const TOTAL = SLIDES.length

// each phone starts on a different slide and is lifted into a fanned arc
const PHONES = [
  { start: 0, lift: '' },
  { start: 1, lift: 'phone--lift' },
  { start: 2, lift: 'phone--lift-lg' },
  { start: 3, lift: 'phone--lift' },
  { start: 4, lift: '' },
]

function Phone({ index, lift }) {
  const slide = SLIDES[index]
  return (
    <button type="button" className={`phone ${lift}`} aria-label={`Example slide ${index + 1} of ${TOTAL}`}>
      <div className="phone__screen">
        <div className="ph-photo" data-tone={slide.tone} data-label="photo" />
        <div className="ph-grad" />
        <div className="ph-top">
          <span className="ph-count">{index + 1} / {TOTAL}</span>
          <div className="ph-dots">
            {Array.from({ length: TOTAL }, (_, i) => (
              <span key={i} className={i === index ? 'on' : ''} />
            ))}
          </div>
        </div>
        <div className="ph-caption" key={index}>
          <div className="hook">{slide.hook}</div>
          <div className="body">{slide.body}</div>
        </div>
        <div className="ph-rail"><i /><i /><i /></div>
        <div className="ph-bottom"><span className="av" />@creator</div>
      </div>
    </button>
  )
}

export default function Hero() {
  const [indices, setIndices] = useState(PHONES.map((p) => p.start))
  const spotRef = useRef(null)

  // auto-advance each phone's slide, staggered so the row feels alive (not synced)
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    let tick = 0
    const id = setInterval(() => {
      tick += 1
      setIndices((prev) => prev.map((cur, i) => ((tick + i) % 3 === 0 ? (cur + 1) % TOTAL : cur)))
    }, 1600)
    return () => clearInterval(id)
  }, [])

  // hero mouse spotlight (rAF-throttled)
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const el = spotRef.current
    if (!el) return
    let raf = 0
    const onMove = (e) => {
      if (raf) return
      raf = requestAnimationFrame(() => {
        el.style.setProperty('--mx', `${(e.clientX / window.innerWidth) * 100}%`)
        el.style.setProperty('--my', `${(e.clientY / window.innerHeight) * 60}%`)
        raf = 0
      })
    }
    window.addEventListener('pointermove', onMove, { passive: true })
    return () => { window.removeEventListener('pointermove', onMove); if (raf) cancelAnimationFrame(raf) }
  }, [])

  const advance = (i) => setIndices((prev) => prev.map((cur, j) => (j === i ? (cur + 1) % TOTAL : cur)))

  return (
    <section className="hero">
      <div className="hero__spot" ref={spotRef} aria-hidden="true" />
      <div className="hero__inner">
        <div className="tag"><span className="dot" />Built for AI-native creators</div>
        <h1 className="hero__title">
          <span className="line"><span>Post every day</span></span>
          <span className="line"><span>on <span className="hl">autopilot</span></span></span>
        </h1>
        <p className="hero__sub">Upload your photos, drop one prompt, and Slidr writes the hook, body &amp; CTA — then renders a scroll-stopping carousel ready for TikTok. No editing software.</p>
        <div className="hero__cta">
          <Link className="btn btn--primary" to="/onboarding">Start free</Link>
          <a className="btn btn--ghost" href="#how">See how it works</a>
        </div>
        <div className="hero__meta">
          <span><b>12,000+</b> slides rendered</span>
          <span><b>~9s</b> avg render</span>
          <span><b>0</b> design skills needed</span>
        </div>
      </div>
      <div className="phones" onPointerDown={(e) => { const i = e.target.closest('[data-pi]')?.dataset.pi; if (i != null) advance(Number(i)) }}>
        {PHONES.map((p, i) => (
          <span key={i} data-pi={i} style={{ display: 'contents' }}>
            <Phone index={indices[i]} lift={p.lift} />
          </span>
        ))}
      </div>
    </section>
  )
}
