import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../../lib/api'
import EmptyState from '../../components/dashboard/EmptyState'
import CreateAlbumModal from '../../components/dashboard/CreateAlbumModal'
import UpgradeModal from '../../components/dashboard/UpgradeModal'
import { useLimits } from '../../lib/limits'

let albumsCache = null

export function prefetchAlbums() {
  if (albumsCache !== null) return
  api.get('/albums').then((data) => { albumsCache = data.albums || [] }).catch(() => {})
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
    if (reached('albums', albums.length)) {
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
                <h3>{a.name}</h3>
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
