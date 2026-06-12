import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../../lib/api'
import EmptyState from '../../components/dashboard/EmptyState'
import CreateAlbumModal from '../../components/dashboard/CreateAlbumModal'
import UpgradeModal from '../../components/dashboard/UpgradeModal'
import { FREE_LIMITS } from '../../lib/limits'

export default function CollectionsPage() {
  const [albums, setAlbums] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [creating, setCreating] = useState(false)
  const [upgrade, setUpgrade] = useState('')

  function startCreate() {
    if (albums.length >= FREE_LIMITS.albums) {
      setUpgrade(`Free accounts can create up to ${FREE_LIMITS.albums} albums. Upgrade your account to get more space.`)
      return
    }
    setCreating(true)
  }

  useEffect(() => {
    let active = true
    api.get('/albums')
      .then((data) => { if (active) setAlbums(data.albums || []) })
      .catch((e) => { if (active) setError(e.message) })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [])

  function handleCreated(album) {
    setAlbums((prev) => [album, ...prev])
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
          onLimit={(msg) => { setCreating(false); setUpgrade(msg) }}
        />
      )}

      {upgrade && <UpgradeModal message={upgrade} onClose={() => setUpgrade('')} />}
    </div>
  )
}
