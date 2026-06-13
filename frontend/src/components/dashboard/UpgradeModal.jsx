import { useState } from 'react'

const PLAN_OPTIONS = [
  { key: 'starter', name: 'Starter', price: '$9', desc: '30 slideshows / month, 5 collections' },
  { key: 'growth', name: 'Growth', price: '$20', desc: 'Unlimited slideshows & collections', featured: true },
  { key: 'scale', name: 'Scale', price: '$69', desc: 'Team seats, API access, priority queue' },
]

export default function UpgradeModal({ onClose }) {
  const [loading, setLoading] = useState(null)
  const [error, setError] = useState('')

  async function startCheckout(plan) {
    setLoading(plan)
    setError('')
    try {
      const res = await fetch('/api/billing/checkout', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ plan }),
      })
      const data = await res.json()
      if (!res.ok || !data.url) throw new Error(data.error || 'Could not start checkout')
      window.location.href = data.url
    } catch (e) {
      setError(e.message)
      setLoading(null)
    }
  }

  return (
    <div className="modal" onMouseDown={onClose}>
      <div className="modal__card upgrade-modal" onMouseDown={(e) => e.stopPropagation()}>
        <h2 className="modal__title">Choose a plan</h2>
        <div className="upgrade-modal__plans">
          {PLAN_OPTIONS.map((p) => (
            <div className={`tier${p.featured ? ' tier--featured' : ''}`} key={p.key}>
              <p className="tier__name">{p.name}</p>
              <div className="tier__price">{p.price}<span>/ mo</span></div>
              <p className="tier__desc">{p.desc}</p>
              <button
                type="button"
                className={`btn btn--block${p.featured ? ' btn--primary' : ' btn--ghost'}`}
                disabled={loading !== null}
                onClick={() => startCheckout(p.key)}
              >
                {loading === p.key ? 'Redirecting…' : 'Choose'}
              </button>
            </div>
          ))}
        </div>
        {error && <p className="form-error">{error}</p>}
        <div className="modal__actions">
          <button type="button" className="btn btn--ghost btn--sm" onClick={onClose}>
            Maybe later
          </button>
        </div>
      </div>
    </div>
  )
}
