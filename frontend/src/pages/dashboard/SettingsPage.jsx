import { useNavigate, useSearchParams } from 'react-router-dom'
import { useState, useEffect } from 'react'
import { signOut } from '../../lib/auth-client'
import PlanBadge from '../../components/dashboard/PlanBadge'
import TikTokConnectCard from '../../components/dashboard/TikTokConnectCard'
import ApiKeysCard from '../../components/dashboard/ApiKeysCard'

let tiktokStatusCache = null

export default function SettingsPage() {
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const [tiktokStatus, setTiktokStatus] = useState(tiktokStatusCache)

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
    if (searchParams.get('tiktok') === 'connected') {
      setSearchParams({}, { replace: true })
    }
  }, [])

  async function handleSignOut() {
    await signOut()
    navigate('/')
  }

  return (
    <div className="dash-page">
      <header className="dash-head">
        <div>
          <h1>Settings</h1>
          <p>Manage your plan, connections, and account.</p>
        </div>
      </header>

      <section className="dash-card">
        <div className="dash-card__head">
          <h2>Plan</h2>
          <button className="btn btn--ghost btn--sm" disabled>Upgrade</button>
        </div>
        <PlanBadge plan="free" status="active" />
      </section>

      <section className="dash-card">
        <div className="dash-card__head">
          <h2>Connections</h2>
        </div>
        <TikTokConnectCard connection={tiktokStatus} onDisconnect={() => fetchTiktokStatus({ force: true })} />
      </section>

      <ApiKeysCard />

      <section className="dash-card">
        <div className="dash-card__head">
          <h2>Account</h2>
        </div>
        <button className="btn btn--ghost btn--sm" onClick={handleSignOut}>Sign out</button>
      </section>
    </div>
  )
}
