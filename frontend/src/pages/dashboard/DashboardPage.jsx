import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { useSession } from '../../lib/auth-client'

// Per-range cache so flipping timeframes doesn't refetch what we've seen.
const overviewCache = {}
const postsCache = {}
let recentCache = null

function formatNum(n) {
  if (n == null) return '—'
  const abs = Math.abs(n)
  if (abs >= 1_000_000) return (n / 1_000_000).toFixed(1).replace(/\.0$/, '') + 'M'
  if (abs >= 1_000) return (n / 1_000).toFixed(1).replace(/\.0$/, '') + 'K'
  return n.toLocaleString()
}

const RANGES = [
  { key: '7', label: '7 days' },
  { key: '30', label: '30 days' },
  { key: '90', label: '90 days' },
  { key: 'all', label: 'All-time' },
]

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

const METRICS = [
  { key: 'views', label: 'Views' },
  { key: 'followers', label: 'Followers' },
  { key: 'likes', label: 'Likes' },
]

function Skeleton() {
  return (
    <>
      <div className="ov-stats" style={{ marginTop: 16 }}>
        {[0, 1, 2, 3].map((i) => <div key={i} className="ov-stat an-skel" style={{ height: 92 }} />)}
      </div>
      <div className="an-skel" style={{ marginTop: 16, height: 236, borderRadius: 'var(--r-lg)' }} />
    </>
  )
}

function DeltaBadge({ delta }) {
  if (delta == null || delta === 0) return null
  const up = delta > 0
  return (
    <span className={`an-delta ${up ? 'an-delta--up' : 'an-delta--down'}`}>
      {up ? '▲' : '▼'} {formatNum(Math.abs(delta))}
    </span>
  )
}

function TrendChart({ series, postSeries, metric, range, onRange }) {
  const [hover, setHover] = useState(null)
  const rangeButtons = (
    <div className="an-chart__range an-seg" role="tablist" aria-label="Timeframe">
      {RANGES.map((r) => (
        <button key={r.key} role="tab" aria-selected={range === r.key}
          className={`an-seg__btn ${range === r.key ? 'is-active' : ''}`}
          onClick={() => onRange(r.key)}>{r.label}</button>
      ))}
    </div>
  )
  // Real daily snapshots win once we have 2+. Until then, fall back to the
  // estimated "cumulative by post date" series (views/likes only).
  let data = series
  let estimated = false
  if (series.length < 2) {
    if (metric !== 'followers' && (postSeries?.length ?? 0) >= 2) {
      data = postSeries
      estimated = true
    } else {
      return (
        <div className="an-chart">
          <div className="an-chart__plot an-chart__plot--empty">
            {rangeButtons}
            <p className="dash-card__note">Trends build up over the next few days — check back soon.</p>
          </div>
        </div>
      )
    }
  }
  const pts = data.map((d) => Number(d[metric] ?? 0))
  const series2 = data
  const W = 720, H = 200, PAD = 8
  const min = Math.min(...pts), max = Math.max(...pts)
  const span = max - min || 1
  const x = (i) => PAD + (i / (pts.length - 1)) * (W - PAD * 2)
  const y = (v) => H - PAD - ((v - min) / span) * (H - PAD * 2)
  const line = pts.map((v, i) => `${i === 0 ? 'M' : 'L'}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(' ')
  const area = `${line} L${x(pts.length - 1).toFixed(1)},${H - PAD} L${x(0).toFixed(1)},${H - PAD} Z`
  const fmtDate = (s) => new Date(s).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
  // Y-axis ticks: highest / middle / lowest value across the timeframe.
  const tickVals = max === min ? [max] : [max, (max + min) / 2, min]
  const ticks = tickVals.map((v) => ({ v, top: (y(v) / H) * 100 }))
  // Hover points in % of the SVG box (which the overlay matches exactly).
  const hoverPts = pts.map((v, i) => ({
    xPct: ((PAD + (i / (pts.length - 1)) * (W - PAD * 2)) / W) * 100,
    yPct: (y(v) / H) * 100,
    value: v,
    date: series2[i].date,
  }))
  const metricLabel = METRICS.find((m) => m.key === metric)?.label || metric
  const fmtFull = (s) => new Date(s).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })
  const hp = hover != null ? hoverPts[hover] : null
  return (
    <div className="an-chart">
      <div className="an-chart__plot">
        {rangeButtons}
        <div className="an-chart__y">
          {ticks.map((t, i) => (
            <span key={i} style={{ top: `${t.top}%` }}>{formatNum(Math.round(t.v))}</span>
          ))}
        </div>
        <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" className="an-chart__svg" role="img" aria-label={`${metric} trend`}>
          <defs>
            <linearGradient id="anFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--accent)" stopOpacity="0.28" />
              <stop offset="100%" stopColor="var(--accent)" stopOpacity="0" />
            </linearGradient>
          </defs>
          {ticks.map((t, i) => (
            <line key={i} x1="0" x2={W} y1={y(t.v)} y2={y(t.v)} stroke="var(--border)" strokeWidth="1" vectorEffect="non-scaling-stroke" />
          ))}
          <path d={area} fill="url(#anFill)" />
          <path d={line} fill="none" stroke="var(--accent)" strokeWidth="2" vectorEffect="non-scaling-stroke" />
        </svg>
        <div
          className="an-chart__overlay"
          onMouseMove={(e) => {
            const rect = e.currentTarget.getBoundingClientRect()
            const f = (e.clientX - rect.left) / rect.width
            const approx = ((f * W - PAD) / (W - PAD * 2)) * (pts.length - 1)
            setHover(Math.max(0, Math.min(pts.length - 1, Math.round(approx))))
          }}
          onMouseLeave={() => setHover(null)}
        >
          {hp && <div className="an-chart__cursor" style={{ left: `${hp.xPct}%` }} />}
          {hp && <div className="an-chart__dot" style={{ left: `${hp.xPct}%`, top: `${hp.yPct}%` }} />}
          {hp && (
            <div className={`an-chart__tip ${hp.xPct > 60 ? 'is-left' : ''}`} style={{ left: `${hp.xPct}%`, top: `${hp.yPct}%` }}>
              <strong>{formatNum(hp.value)}</strong>
              <span>{metricLabel} · {fmtFull(hp.date)}</span>
            </div>
          )}
        </div>
      </div>
      <div className="an-chart__axis">
        <span>{fmtDate(series2[0].date)}</span>
        <span>{fmtDate(series2[series2.length - 1].date)}</span>
      </div>
      {estimated && (
        <p className="ov-kpi-note" style={{ marginTop: 6 }}>
          Estimated from post dates — real daily trends start once 2+ days of tracking accrue.
        </p>
      )}
    </div>
  )
}

function postCaption(p) {
  return (p.title && p.title.trim()) || (p.video_description && p.video_description.trim()) || 'Untitled'
}

function RecentPostsGrid({ posts }) {
  if (!posts?.length) return <p className="dash-card__note">No posts yet.</p>
  return (
    <div className="an-recent">
      {posts.map((p) => {
        const Card = (
          <>
            <div className="an-recent__thumb">
              {p.cover_image_url
                ? <img src={p.cover_image_url} alt="" loading="lazy" />
                : <div className="an-recent__thumb--empty" />}
              <span className="an-recent__views">{formatNum(p.view_count)} views</span>
            </div>
            <p className="an-recent__caption">{postCaption(p)}</p>
            <div className="an-recent__meta">
              <span>{formatNum(p.like_count)} likes</span>
              <span>{formatNum(p.comment_count)} comments</span>
            </div>
          </>
        )
        return p.share_url ? (
          <a key={p.tiktok_video_id} className="an-recent__card" href={p.share_url} target="_blank" rel="noopener noreferrer">{Card}</a>
        ) : (
          <div key={p.tiktok_video_id} className="an-recent__card an-recent__card--static">{Card}</div>
        )
      })}
    </div>
  )
}

const SORTS = [
  { key: 'views', label: 'Views' },
  { key: 'engagement', label: 'Engagement' },
  { key: 'shares', label: 'Shares' },
]

const TOP_POSTS_PAGE_SIZE = 8

function TopPostsTable({ posts, sort, onSort }) {
  const [visible, setVisible] = useState(TOP_POSTS_PAGE_SIZE)
  useEffect(() => { setVisible(TOP_POSTS_PAGE_SIZE) }, [posts, sort])
  if (!posts?.length) return <p className="dash-card__note">No posts in this timeframe.</p>
  const shown = posts.slice(0, visible)
  const hasMore = visible < posts.length
  return (
    <div className="an-table-wrap">
      <div className="an-sorts">
        {SORTS.map((s) => (
          <button key={s.key} className={`an-seg__btn ${sort === s.key ? 'is-active' : ''}`} onClick={() => onSort(s.key)}>{s.label}</button>
        ))}
      </div>
      <table className="an-table">
        <thead>
          <tr><th>Post</th><th>Views</th><th>Likes</th><th>Shares</th><th>Eng.</th></tr>
        </thead>
        <tbody>
          {shown.map((p) => (
            <tr key={p.tiktok_video_id}>
              <td className="an-table__post">
                {p.cover_image_url && <img src={p.cover_image_url} alt="" loading="lazy" />}
                <span>{postCaption(p)}</span>
              </td>
              <td>{formatNum(p.view_count)} <DeltaBadge delta={p.view_delta} /></td>
              <td>{formatNum(p.like_count)}</td>
              <td>{formatNum(p.share_count)}</td>
              <td>{p.engagement_rate != null ? p.engagement_rate + '%' : '—'}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {hasMore && (
        <button className="btn btn--sm" style={{ marginTop: 12 }} onClick={() => setVisible((v) => v + TOP_POSTS_PAGE_SIZE)}>
          Load more
        </button>
      )}
    </div>
  )
}

export default function DashboardPage() {
  const { data: session } = useSession()
  const [range, setRange] = useState('30')
  const [metric, setMetric] = useState('views')
  const [sort, setSort] = useState('views')
  const [overview, setOverview] = useState(() => overviewCache['30'] || null)
  const [posts, setPosts] = useState(() => postsCache['30:views'] || null)
  const [recent, setRecent] = useState(recentCache)
  const [loading, setLoading] = useState(!overviewCache['30'])
  const [error, setError] = useState(null)

  useEffect(() => {
    let active = true
    if (recentCache) { setRecent(recentCache) }
    else {
      fetch('/api/analytics/recent-posts?limit=10')
        .then((r) => r.json())
        .then((d) => { if (active) { recentCache = d; setRecent(d) } })
        .catch(() => {})
    }
    return () => { active = false }
  }, [])

  useEffect(() => {
    let active = true
    const ovKey = range
    const postsKey = `${range}:${sort}`
    const haveOv = overviewCache[ovKey]
    const havePosts = postsCache[postsKey]
    if (haveOv) setOverview(haveOv)
    if (havePosts) setPosts(havePosts)
    if (haveOv && havePosts) { setLoading(false); return }
    setLoading(true)
    Promise.all([
      haveOv ? Promise.resolve(haveOv) : fetch(`/api/analytics/overview?range=${range}`).then((r) => r.json()),
      havePosts ? Promise.resolve(havePosts) : fetch(`/api/analytics/posts?range=${range}&sort=${sort}`).then((r) => r.json()),
    ])
      .then(([ov, ps]) => {
        if (!active) return
        overviewCache[ovKey] = ov; postsCache[postsKey] = ps
        setOverview(ov); setPosts(ps); setError(null)
      })
      .catch(() => { if (active) setError('Failed to load analytics.') })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [range, sort])

  const name = (session?.user?.name || '').split(' ')[0]
  const connected = overview?.connected
  const kpis = overview?.kpis
  const series = overview?.series || []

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

      <p className="ov-section-label" style={{ margin: '40px 0 0' }}>Performance</p>

      {loading && !overview && <Skeleton />}
      {error && <p className="auth-error">{error}</p>}

      {overview && !connected && (
        <div className="ov-connect" style={{ marginTop: 16 }}>
          <p>Connect your TikTok account to see your followers, views, and post performance here.</p>
          <Link className="btn btn--primary btn--sm" to="/dashboard/settings">Connect in Settings</Link>
        </div>
      )}

      {connected && (
        <>
          {kpis && (
            <div className="ov-stats" style={{ marginTop: 16 }}>
              <div className="ov-stat">
                <span className="ov-stat__value">{formatNum(kpis.followers.value)}</span>
                <span className="ov-stat__label">Followers <DeltaBadge delta={kpis.followers.delta} /></span>
              </div>
              <div className="ov-stat">
                <span className="ov-stat__value">{formatNum(kpis.total_views.value)}</span>
                <span className="ov-stat__label">Total Views <DeltaBadge delta={kpis.total_views.delta} /></span>
              </div>
              <div className="ov-stat">
                <span className="ov-stat__value">{formatNum(kpis.total_likes.value)}</span>
                <span className="ov-stat__label">Total Likes <DeltaBadge delta={kpis.total_likes.delta} /></span>
              </div>
              <div className="ov-stat">
                <span className="ov-stat__value">{kpis.engagement_rate.value}%</span>
                <span className="ov-stat__label">Engagement</span>
              </div>
            </div>
          )}

          <div className="an-card" style={{ marginTop: 16 }}>
            <div className="an-metric-row">
              {METRICS.map((m) => (
                <button key={m.key} className={`an-seg__btn ${metric === m.key ? 'is-active' : ''}`} onClick={() => setMetric(m.key)}>{m.label}</button>
              ))}
            </div>
            <TrendChart series={series} postSeries={overview?.post_series || []} metric={metric} range={range} onRange={setRange} />
          </div>
          {overview.tracking_since && (
            <p className="ov-kpi-note" style={{ marginTop: 8 }}>Tracking since {new Date(overview.tracking_since).toLocaleDateString()}</p>
          )}

          <p className="ov-section-label">Recent posts</p>
          <RecentPostsGrid posts={recent?.posts} />

          <p className="ov-section-label">Top posts</p>
          <TopPostsTable posts={posts?.posts} sort={sort} onSort={setSort} />
        </>
      )}
    </div>
  )
}
