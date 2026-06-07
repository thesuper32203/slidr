import { Link, useNavigate } from 'react-router-dom'
import { signOut } from '../../lib/auth-client'
import PlanBadge from '../../components/dashboard/PlanBadge'
import TikTokConnectCard from '../../components/dashboard/TikTokConnectCard'

export default function SettingsPage() {
  const navigate = useNavigate()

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
        <TikTokConnectCard />
      </section>

      <section className="dash-card">
        <div className="dash-card__head">
          <h2>Developer</h2>
          <Link className="btn btn--ghost btn--sm" to="/dashboard/developer">Open developer</Link>
        </div>
        <p className="dash-card__note">
          API keys and endpoint docs for the slidr MCP live on the developer page.
        </p>
      </section>

      <section className="dash-card">
        <div className="dash-card__head">
          <h2>Account</h2>
        </div>
        <button className="btn btn--ghost btn--sm" onClick={handleSignOut}>Sign out</button>
      </section>
    </div>
  )
}
