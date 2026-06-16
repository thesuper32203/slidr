import { Link } from 'react-router-dom'

const Check = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d="M3 8l3.5 3.5L13 4" />
  </svg>
)

const tiers = [
  {
    name: 'Starter',
    price: '$9',
    desc: 'For creators just getting started with consistent posting.',
    items: ['30 slideshows / month', '5 photo collections', 'AI caption assist', 'Standard rendering', 'MCP support'],
    cta: 'Get started',
    featured: false,
  },
  {
    name: 'Growth',
    price: '$20',
    desc: 'For creators publishing daily and building a real audience.',
    items: ['Unlimited slideshows', 'Unlimited collections', 'AI caption assist', 'Batch rendering', 'MCP support', 'Analytics dashboard'],
    cta: 'Get started',
    featured: true,
  },
  {
    name: 'Scale',
    price: '$69',
    desc: 'For teams and power users managing multiple accounts.',
    items: ['Everything in Growth', 'Up to 5 team seats', 'Priority rendering queue', 'API access', 'Dedicated support'],
    cta: 'Get started',
    featured: false,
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
