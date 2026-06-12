import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'

let dashboardStatsCache = null

function formatNum(n) {
  if (n == null) return '—'
  if (n >= 1_000_000) return (n / 1_000_000).toFixed(1).replace(/\.0$/, '') + 'M'
  if (n >= 1_000) return (n / 1_000).toFixed(1).replace(/\.0$/, '') + 'K'
  return n.toLocaleString()
}

export default function DashboardPage() {
  const [stats, setStats] = useState(dashboardStatsCache)
  const [loading, setLoading] = useState(!dashboardStatsCache)
  const [error, setError] = useState(null)

  useEffect(() => {
    if (dashboardStatsCache) return
    let active = true
    setLoading(true)
    fetch('/api/tiktok/stats')
      .then(r => r.json())
      .then(data => {
        if (!active) return
        dashboardStatsCache = data
        setStats(data)
      })
      .catch(() => { if (active) setError('Failed to load stats.') })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [])

  return (
    <div className="dash-page">
      <div className="dash-head">
        <h1>Dashboard</h1>
      </div>

      {loading && <p className="dash-card__note">Loading…</p>}
      {error && !loading && <p className="auth-error">{error}</p>}

      {!loading && !error && (
        <section>
          <h2 style={{ fontSize: '0.85rem', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.06em', opacity: 0.5, marginBottom: '1rem' }}>
            TikTok
          </h2>

          {!stats?.connected ? (
            <p className="dash-card__note">
              Connect your TikTok account in{' '}
              <Link to="/dashboard/settings" style={{ textDecoration: 'underline' }}>Settings</Link>{' '}
              to see your stats.
            </p>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(160px, 1fr))', gap: '1rem' }}>
              {[
                { label: 'Followers', value: stats.follower_count },
                { label: 'Following', value: stats.following_count },
                { label: 'Videos', value: stats.video_count },
                { label: 'Likes', value: stats.likes_count },
              ].map(({ label, value }) => (
                <div key={label} className="album-card" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '1.5rem 1rem', gap: '0.4rem', cursor: 'default' }}>
                  <span style={{ fontSize: '2rem', fontWeight: 700, lineHeight: 1 }}>{formatNum(value)}</span>
                  <span style={{ fontSize: '0.8rem', opacity: 0.55, fontWeight: 500 }}>{label}</span>
                </div>
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  )
}
