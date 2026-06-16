import { useNavigate, useSearchParams } from 'react-router-dom'
import { useState, useEffect } from 'react'
import { signOut } from '../../lib/auth-client'
import PlanBadge from '../../components/dashboard/PlanBadge'
import TikTokConnectCard from '../../components/dashboard/TikTokConnectCard'
import UpgradeModal from '../../components/dashboard/UpgradeModal'

let tiktokStatusCache = null
let billingCache = null

export async function prefetchBilling() {
  if (billingCache) return
  try {
    const res = await fetch('/api/billing/status', { credentials: 'include' })
    if (res.ok) billingCache = await res.json()
  } catch {}
}

export default function SettingsPage() {
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const [tiktokStatus, setTiktokStatus] = useState(tiktokStatusCache)
  const [billing, setBilling] = useState(billingCache)
  const [showUpgrade, setShowUpgrade] = useState(false)
  const [portalLoading, setPortalLoading] = useState(false)

  async function fetchBilling() {
    try {
      const res = await fetch('/api/billing/status', { credentials: 'include' })
      if (res.ok) {
        billingCache = await res.json()
        setBilling(billingCache)
      }
    } catch {}
  }

  async function openPortal() {
    setPortalLoading(true)
    try {
      const res = await fetch('/api/billing/portal', { method: 'POST', credentials: 'include' })
      const data = await res.json()
      if (res.ok && data.url) window.location.href = data.url
      else setPortalLoading(false)
    } catch {
      setPortalLoading(false)
    }
  }

  async function fetchTiktokStatus({ force = false } = {}) {
    if (!force && tiktokStatusCache !== null) {
      setTiktokStatus(tiktokStatusCache)
    }
    try {
      const res = await fetch('/api/tiktok/status', { credentials: 'include' })
      if (res.ok) {
        const data = await res.json()
        tiktokStatusCache = data
        setTiktokStatus(data)
      }
    } catch {}
  }

  useEffect(() => {
    fetchTiktokStatus()
    fetchBilling()
    if (searchParams.get('tiktok') === 'upgrade') {
      setShowUpgrade(true)
    }
    if (searchParams.get('tiktok') || searchParams.get('billing')) {
      setSearchParams({}, { replace: true })
    }
  }, [])

  const isPro = Boolean(billing && billing.plan !== 'free'
    && (billing.status === 'active' || billing.status === 'trialing'))

  async function handleSignOut() {
    await signOut()
    navigate('/')
  }

  return (
    <div className="dash-page">
      <header className="dash-head">
        <div>
          <p className="dash-eyebrow">Account</p>
          <h1>Settings</h1>
          <p>Manage your plan, connections, and account.</p>
        </div>
      </header>

      <section className="dash-card">
        <div className="dash-card__head">
          <h2>Plan</h2>
          {billing && (billing.plan !== 'free' ? (
            <button className="btn btn--ghost btn--sm" onClick={openPortal} disabled={portalLoading}>
              {portalLoading ? 'Opening…' : 'Manage billing'}
            </button>
          ) : (
            <button className="btn btn--ghost btn--sm" onClick={() => setShowUpgrade(true)}>Upgrade</button>
          ))}
        </div>
        {billing ? (
          <PlanBadge
            plan={billing.plan}
            status={billing.status}
            renewsAt={billing.current_period_end
              ? new Date(billing.current_period_end).toLocaleDateString()
              : undefined}
          />
        ) : (
          <p className="muted">Loading…</p>
        )}
      </section>

      <section className="dash-card">
        <div className="dash-card__head">
          <h2>Connections</h2>
        </div>
        <TikTokConnectCard
          connection={tiktokStatus}
          isPro={isPro}
          onUpgrade={() => setShowUpgrade(true)}
          onDisconnect={() => fetchTiktokStatus({ force: true })}
        />
      </section>

      <section className="dash-card">
        <div className="dash-card__head">
          <h2>Account</h2>
        </div>
        <button className="btn btn--ghost btn--sm" onClick={handleSignOut}>Sign out</button>
      </section>

      {showUpgrade && <UpgradeModal onClose={() => setShowUpgrade(false)} />}
    </div>
  )
}
