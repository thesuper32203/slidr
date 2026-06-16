import { Link } from 'react-router-dom'

const Check = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d="M3 8l3.5 3.5L13 4" />
  </svg>
)

const tiers = [
  {
    name: 'Free',
    price: '$0',
    desc: 'Try it out and post your first few slideshows.',
    items: ['2 photo collections', '4 slideshow renders / month', 'AI caption assist', 'Manual download & post'],
    cta: 'Get started',
    featured: false,
  },
  {
    name: 'Pro',
    price: '$9.99',
    desc: 'Everything unlimited, plus auto-publishing and AI agent access.',
    items: [
      'Unlimited photo collections',
      'Unlimited slideshow renders',
      'Automatic upload to TikTok',
      'MCP access for AI agents',
      'AI caption assist',
      'Batch rendering',
      'Analytics dashboard',
      'Priority support',
    ],
    cta: 'Get Pro',
    featured: true,
  },
]

export default function Pricing() {
  return (
    <section className="section" id="pricing">
      <div className="wrap">
        <div className="section-head reveal">
          <p className="eyebrow eyebrow--center">Pricing</p>
          <h2>Simple pricing, no surprises</h2>
          <p>Start free. Upgrade when you're ready to scale.</p>
        </div>
        <div className="pricing">
          {tiers.map((t) => (
            <div className={`tier reveal${t.featured ? ' tier--featured' : ''}`} key={t.name}>
              {t.featured && <span className="tier__badge">Most popular</span>}
              <p className="tier__name">{t.name}</p>
              <div className="tier__price">{t.price}<span>/ mo</span></div>
              <p className="tier__desc">{t.desc}</p>
              <ul className="tier__list">
                {t.items.map((item) => (
                  <li key={item}><Check />{item}</li>
                ))}
              </ul>
              <Link className={`btn btn--block${t.featured ? ' btn--primary' : ' btn--ghost'}`} to="/onboarding">{t.cta}</Link>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
