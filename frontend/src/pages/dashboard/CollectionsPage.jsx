import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../../lib/api'
import EmptyState from '../../components/dashboard/EmptyState'
import CreateAlbumModal from '../../components/dashboard/CreateAlbumModal'
import UpgradeModal from '../../components/dashboard/UpgradeModal'
import { useLimits } from '../../lib/limits'
import { prefetchAlbumDetail } from './AlbumDetailPage'

let albumsCache = null

export function prefetchAlbums() {
  if (albumsCache !== null) return
  api.get('/albums').then((data) => { albumsCache = data.albums || [] }).catch(() => {})
}

// Warm each album's detail (image list + first image) with bounded concurrency
// so opening an album from the grid is instant.
function prefetchAllDetails(albums) {
  const ids = albums.map((a) => a.id)
  let i = 0
  const worker = () => {
    if (i >= ids.length) return Promise.resolve()
    return prefetchAlbumDetail(ids[i++]).then(worker)
  }
  for (let n = 0; n < 3; n++) worker()
}

export default function CollectionsPage() {
  const [albums, setAlbums] = useState(albumsCache || [])
  const [loading, setLoading] = useState(albumsCache === null)
  const [error, setError] = useState('')
  const [creating, setCreating] = useState(false)
  const [upgrade, setUpgrade] = useState(false)
  const [rateLimitMsg, setRateLimitMsg] = useState('')
  const reached = useLimits()

  function startCreate() {
    const userAlbumCount = albums.filter((a) => !a.is_template).length
    if (reached('albums', userAlbumCount)) {
      setUpgrade(true)
      return
    }
    setCreating(true)
  }

  useEffect(() => {
    let active = true
    api.get('/albums')
      .then((data) => {
        if (!active) return
        const fresh = data.albums || []
        const ids = fresh.map((a) => a.id).join(',')
        if (!albumsCache || albumsCache.map((a) => a.id).join(',') !== ids) {
          albumsCache = fresh
          setAlbums(fresh)
        }
        prefetchAllDetails(fresh)
      })
      .catch((e) => { if (active && albumsCache === null) setError(e.message) })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [])

  function handleCreated(album) {
    setAlbums((prev) => {
      const next = [album, ...prev]
      albumsCache = next
      return next
    })
    setCreating(false)
  }

  return (
    <div className="dash-page">
      <header className="dash-head dash-head--row">
        <div>
          <p className="dash-eyebrow">Library</p>
          <h1>Collections</h1>
          <p>Your albums. Each one holds the pictures from a search query.</p>
        </div>
        <button className="btn btn--primary btn--sm" onClick={startCreate}>
          + Create album
        </button>
      </header>

      {loading && <p className="dash-card__note">Loading…</p>}
      {error && !loading && <p className="auth-error">{error}</p>}

      {!loading && !error && albums.length === 0 && (
        <EmptyState
          title="No albums yet"
          message="Create your first album to start collecting pictures."
        >
          <button className="btn btn--primary btn--sm" onClick={startCreate} style={{ marginTop: '18px' }}>
            + Create album
          </button>
        </EmptyState>
      )}

      {!loading && albums.length > 0 && (
        <div className="album-grid">
          {albums.map((a) => (
            <Link key={a.id} className="album-card" to={`/dashboard/collections/${a.id}`}>
              <div className="album-card__cover" style={a.preview ? { backgroundImage: `url(${a.preview})` } : undefined} />
              <div className="album-card__body">
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <h3 style={{ margin: 0 }}>{a.name}</h3>
                  {a.is_template && (
                    <span style={{
                      fontSize: '12px', fontWeight: 600, letterSpacing: '0.04em',
                      padding: '2px 6px', borderRadius: '4px',
                      background: 'var(--surface-2)', color: 'var(--text-muted)',
                      flexShrink: 0,
                    }}>TEMPLATE</span>
                  )}
                </div>
                {a.search_query && <p>{a.search_query}</p>}
              </div>
            </Link>
          ))}
        </div>
      )}

      {creating && (
        <CreateAlbumModal
          onClose={() => setCreating(false)}
          onCreated={handleCreated}
          onLimit={() => { setCreating(false); setUpgrade(true) }}
          onRateLimit={(msg) => { setCreating(false); setRateLimitMsg(msg) }}
        />
      )}

      {upgrade && <UpgradeModal onClose={() => setUpgrade(false)} />}

      {rateLimitMsg && (
        <div className="modal" onMouseDown={() => setRateLimitMsg('')}>
          <div className="modal__card" onMouseDown={(e) => e.stopPropagation()}>
            <h2 className="modal__title">Slow down a bit</h2>
            <p className="dash-card__note" style={{ marginBottom: '20px' }}>{rateLimitMsg}</p>
            <div className="modal__actions">
              <button className="btn btn--primary btn--sm" onClick={() => setRateLimitMsg('')}>Got it</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
