import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../../lib/api'
import EmptyState from '../../components/dashboard/EmptyState'

export default function SlideshowsPage() {
  const [slideshows, setSlideshows] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    api.get('/slideshows')
      .then((data) => { if (active) setSlideshows(data.slideshows || []) })
      .catch((e) => { if (active) setError(e.message) })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [])

  return (
    <div className="dash-page">
      <header className="dash-head">
        <div>
          <h1>Slideshows</h1>
          <p>Every slideshow you've generated. Each one holds the slides built for a single prompt.</p>
        </div>
      </header>

      {loading && <p className="dash-card__note">Loading…</p>}
      {error && !loading && <p className="auth-error">{error}</p>}

      {!loading && !error && slideshows.length === 0 && (
        <EmptyState
          title="No slideshows yet"
          message="Slideshows are built by your MCP from a prompt. When one is ready, it'll appear here."
        />
      )}

      {!loading && slideshows.length > 0 && (
        <div className="album-grid">
          {slideshows.map((s) => (
            <Link key={s.id} className="album-card" to={`/dashboard/slideshows/${s.id}`}>
              <div className="album-card__cover" style={s.thumbnail ? { backgroundImage: `url(${s.thumbnail})` } : undefined} />
              <div className="album-card__body">
                <h3>{s.name}</h3>
                <p>{s.slide_count} slide{s.slide_count === 1 ? '' : 's'}</p>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}
