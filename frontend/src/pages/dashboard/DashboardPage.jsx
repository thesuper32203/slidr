import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { useSession } from '../../lib/auth-client'

let dashboardStatsCache = null
let dashboardKpisCache = null

function formatNum(n) {
  if (n == null) return '—'
  if (n >= 1_000_000) return (n / 1_000_000).toFixed(1).replace(/\.0$/, '') + 'M'
  if (n >= 1_000) return (n / 1_000).toFixed(1).replace(/\.0$/, '') + 'K'
  return n.toLocaleString()
}

const ACTIONS = [
  {
    to: '/dashboard/slideshows/create',
    title: 'Create a slideshow',
    body: 'Turn a collection and a script into a finished, captioned carousel.',
    icon: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><rect x="2" y="4" width="20" height="14" rx="2" /><path d="M10 9l5 3-5 3V9z" fill="currentColor" stroke="none" /></svg>,
  },
  {
    to: '/dashboard/collections',
    title: 'New collection',
    body: 'Gather and organize the photos behind your next batch of posts.',
    icon: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="3" width="7" height="7" rx="1" /><rect x="14" y="3" width="7" height="7" rx="1" /><rect x="3" y="14" width="7" height="7" rx="1" /><rect x="14" y="14" width="7" height="7" rx="1" /></svg>,
  },
  {
    to: '/dashboard/scripts',
    title: 'Write a script',
    body: 'Draft the hook, body, and CTA captions for each slide.',
    icon: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" /><path d="M14 2v6h6M8 13h8M8 17h8M8 9h2" /></svg>,
  },
  {
    to: '/dashboard/settings',
    title: 'Connect TikTok',
    body: 'Link your account to post slideshows and track your stats.',
    icon: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="M9 12a4 4 0 1 0 4 4V4a5 5 0 0 0 5 5" /></svg>,
  },
]

export default function DashboardPage() {
  const { data: session } = useSession()
  const [stats, setStats] = useState(dashboardStatsCache)
  const [kpis, setKpis] = useState(dashboardKpisCache)
  const [loading, setLoading] = useState(!dashboardStatsCache)
  const [error, setError] = useState(null)

  useEffect(() => {
    if (dashboardStatsCache) return
    let active = true
    setLoading(true)
    Promise.all([
      fetch('/api/tiktok/stats').then(r => r.json()),
      fetch('/api/tiktok/kpis').then(r => r.json()),
    ])
      .then(([statsData, kpisData]) => {
        if (!active) return
        dashboardStatsCache = statsData
        dashboardKpisCache = kpisData
        setStats(statsData)
        setKpis(kpisData)
      })
      .catch(() => { if (active) setError('Failed to load stats.') })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [])

  const name = (session?.user?.name || '').split(' ')[0]

  return (
    <div className="dash-page">
      <div className="dash-head">
        <p className="dash-eyebrow">Dashboard</p>
        <h1 className="ov-greeting">Welcome back{name ? <>, <b>{name}</b></> : ''}</h1>
        <p className="ov-sub">Jump back in — build a slideshow, organize photos, or check how your posts are doing.</p>
      </div>

      <p className="ov-section-label">Quick actions</p>
      <div className="ov-actions">
        {ACTIONS.map((a) => (
          <Link key={a.to} className="ov-card" to={a.to}>
            <span className="ov-card__icon">{a.icon}</span>
            <div>
              <h3>{a.title}</h3>
              <p>{a.body}</p>
            </div>
          </Link>
        ))}
      </div>

      <p className="ov-section-label">Your TikTok</p>
      {loading && <p className="dash-card__note">Loading…</p>}
      {error && !loading && <p className="auth-error">{error}</p>}

      {!loading && !error && (
        !stats?.connected ? (
          <div className="ov-connect">
            <p>Connect your TikTok account to see your followers, views, and likes here.</p>
            <Link className="btn btn--primary btn--sm" to="/dashboard/settings">Connect in Settings</Link>
          </div>
        ) : (
          <>
            <div className="ov-stats">
              {[
                { label: 'Followers', value: stats.follower_count },
                { label: 'Following', value: stats.following_count },
                { label: 'Videos', value: stats.video_count },
                { label: 'Likes', value: stats.likes_count },
              ].map(({ label, value }) => (
                <div key={label} className="ov-stat">
                  <span className="ov-stat__value">{formatNum(value)}</span>
                  <span className="ov-stat__label">{label}</span>
                </div>
              ))}
            </div>

            {kpis?.connected && !kpis?.no_videos && (
              <>
                <p className="ov-section-label" style={{ marginTop: '1.5rem' }}>
                  Performance <span className="ov-kpi-note">(last {kpis.video_sample} posts)</span>
                </p>
                <div className="ov-stats">
                  {[
                    { label: 'Total Views', value: kpis.total_views },
                    { label: 'Avg Views / Post', value: kpis.avg_views },
                    { label: 'Total Shares', value: kpis.total_shares },
                    { label: 'Engagement Rate', value: kpis.engagement_rate, suffix: '%' },
                  ].map(({ label, value, suffix }) => (
                    <div key={label} className="ov-stat">
                      <span className="ov-stat__value">
                        {suffix ? (value ?? '—') + suffix : formatNum(value)}
                      </span>
                      <span className="ov-stat__label">{label}</span>
                    </div>
                  ))}
                </div>
              </>
            )}
          </>
        )
      )}
    </div>
  )
}
