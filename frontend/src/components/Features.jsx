const features = [
  {
    title: 'Slide builder',
    body: 'Arrange photos and captions in a visual editor built for TikTok\'s 9:16 format. No design skills required.',
    icon: <svg viewBox="0 0 22 22" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="3" width="7" height="10" rx="1"/><rect x="12" y="3" width="7" height="6" rx="1"/><rect x="12" y="13" width="7" height="6" rx="1"/><rect x="3" y="16" width="7" height="3" rx="1"/></svg>,
  },
  {
    title: 'Photo collections',
    body: 'Organize your assets into collections by theme or campaign. Reuse photos across multiple slideshows without re-uploading.',
    icon: <svg viewBox="0 0 22 22" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="12" y="3" width="7" height="7" rx="1"/><rect x="3" y="12" width="7" height="7" rx="1"/><rect x="12" y="12" width="7" height="7" rx="1"/></svg>,
  },
  {
    title: 'AI caption assist',
    body: 'Generate scroll-stopping hooks, body copy, and CTAs with one click. Trained on high-performing creator formats.',
    icon: <svg viewBox="0 0 22 22" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><path d="M11 3C7.5 3 5 5.5 5 8c0 2 1.2 3.7 3 4.5V14h6v-1.5c1.8-.8 3-2.5 3-4.5 0-2.5-2.5-5-6-5z"/><path d="M8 17h6M9 19.5h4"/></svg>,
  },
  {
    title: 'Batch rendering',
    body: 'Queue up multiple slideshows and render them all at once. Wake up to a full week of content ready to post.',
    icon: <svg viewBox="0 0 22 22" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="12" y="3" width="7" height="7" rx="1"/><rect x="3" y="12" width="7" height="7" rx="1"/><path d="M15 19v-4M12 16l3-3 3 3"/></svg>,
  },
  {
    title: 'MCP support',
    body: 'Connect Slidr to Claude, Cursor, or any MCP-compatible agent. Build and render slideshows without opening a browser.',
    icon: <svg viewBox="0 0 22 22" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="8"/><path d="M11 7v4l3 2"/></svg>,
  },
  {
    title: 'Analytics',
    body: 'Track render history, caption performance, and collection usage. See what\'s working so you can double down on it.',
    icon: <svg viewBox="0 0 22 22" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><path d="M3 17l4-6 4 4 3-5 5 7"/><path d="M3 3h16v16"/></svg>,
  },
]

const SPANS = ['feature--lg', 'feature--sm', 'feature--sm', 'feature--lg', 'feature--md', 'feature--md']

export default function Features() {
  return (
    <section className="section section--tight" id="features">
      <div className="wrap">
        <div className="section-head reveal">
          <p className="eyebrow eyebrow--center">Features</p>
          <h2>Everything you need to ship daily</h2>
          <p>Built for creators who publish consistently — not for one-off projects.</p>
        </div>
        <div className="features features--bento">
          {features.map((f, i) => (
            <div className={`feature reveal ${SPANS[i] || ''}`} key={f.title}>
              <div className="feature__icon">{f.icon}</div>
              <h3>{f.title}</h3>
              <p>{f.body}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
