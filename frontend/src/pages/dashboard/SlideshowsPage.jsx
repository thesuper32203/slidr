import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../../lib/api'
import EmptyState from '../../components/dashboard/EmptyState'

export default function SlideshowsPage() {
  const [slideshows, setSlideshows] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [confirm, setConfirm] = useState(null)
  const [deleting, setDeleting] = useState(false)

  useEffect(() => {
    let active = true
    api.get('/slideshows')
      .then((data) => { if (active) setSlideshows(data.slideshows || []) })
      .catch((e) => { if (active) setError(e.message) })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [])

  async function handleDelete() {
    if (!confirm) return
    setDeleting(true)
    try {
      await api.del(`/slideshows/${confirm.id}`)
      setSlideshows((prev) => prev.filter((s) => s.id !== confirm.id))
      setConfirm(null)
    } catch (e) {
      setError(e.message)
    } finally {
      setDeleting(false)
    }
  }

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
            <div key={s.id} className="album-card-wrap">
              <Link className="album-card" to={`/dashboard/slideshows/${s.id}`}>
                <div className="album-card__cover" style={s.thumbnail ? { backgroundImage: `url(${s.thumbnail})` } : undefined} />
                <div className="album-card__body">
                  <h3>{s.name}</h3>
                  <p>{s.slide_count} slide{s.slide_count === 1 ? '' : 's'}</p>
                </div>
              </Link>
              <button
                className="album-card__delete"
                title="Delete slideshow"
                onClick={(e) => { e.preventDefault(); setConfirm(s) }}
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                  <path d="M3 6h18M8 6V4a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2M6 6l1 14a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-14" />
                </svg>
              </button>
            </div>
          ))}
        </div>
      )}

      {confirm && (
        <div className="modal" onMouseDown={() => !deleting && setConfirm(null)}>
          <div className="modal__card" onMouseDown={(e) => e.stopPropagation()}>
            <h2 className="modal__title">Delete this slideshow?</h2>
            <p className="dash-card__note" style={{ marginBottom: '22px' }}>
              “{confirm.name}” and all {confirm.slide_count} of its slides will be permanently removed.
            </p>
            <div className="modal__actions">
              <button className="btn btn--ghost btn--sm" disabled={deleting} onClick={() => setConfirm(null)}>Cancel</button>
              <button className="btn btn--sm btn--danger-solid" disabled={deleting} onClick={handleDelete}>
                {deleting ? 'Deleting…' : 'Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
