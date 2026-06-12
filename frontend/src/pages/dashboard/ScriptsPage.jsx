import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../../lib/api'
import EmptyState from '../../components/dashboard/EmptyState'
import CreateScriptCollectionModal from '../../components/dashboard/CreateScriptCollectionModal'
import UpgradeModal from '../../components/dashboard/UpgradeModal'
import { FREE_LIMITS } from '../../lib/limits'

export default function ScriptsPage() {
  const [collections, setCollections] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [creating, setCreating] = useState(false)
  const [upgrade, setUpgrade] = useState('')

  function startCreate() {
    if (collections.length >= FREE_LIMITS.scriptCollections) {
      setUpgrade(`Free accounts can create up to ${FREE_LIMITS.scriptCollections} script collections. Upgrade your account to get more space.`)
      return
    }
    setCreating(true)
  }

  useEffect(() => {
    let active = true
    api.get('/scripts')
      .then((data) => { if (active) setCollections(data.collections || []) })
      .catch((e) => { if (active) setError(e.message) })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [])

  function handleCreated(collection) {
    setCollections((prev) => [collection, ...prev])
    setCreating(false)
  }

  return (
    <div className="dash-page">
      <header className="dash-head dash-head--row">
        <div>
          <h1>Scripts</h1>
          <p>Your script collections. Each one holds the page-by-page script for a video.</p>
        </div>
        <button className="btn btn--primary btn--sm" onClick={startCreate}>
          + New collection
        </button>
      </header>

      {loading && <p className="dash-card__note">Loading…</p>}
      {error && !loading && <p className="auth-error">{error}</p>}

      {!loading && !error && collections.length === 0 && (
        <EmptyState
          title="No script collections yet"
          message="Create your first collection to start writing video scripts."
        >
          <button className="btn btn--primary btn--sm" onClick={startCreate} style={{ marginTop: '18px' }}>
            + New collection
          </button>
        </EmptyState>
      )}

      {!loading && collections.length > 0 && (
        <div className="album-grid">
          {collections.map((c) => (
            <Link key={c.id} className="album-card" to={`/dashboard/scripts/${c.id}`}>
              <div className="album-card__cover album-card__cover--script">
                <span className="script-card__count">{c.page_count}/10</span>
              </div>
              <div className="album-card__body">
                <h3>{c.name}</h3>
                <p>{c.page_count === 1 ? '1 page' : `${c.page_count} pages`}</p>
              </div>
            </Link>
          ))}
        </div>
      )}

      {creating && (
        <CreateScriptCollectionModal
          onClose={() => setCreating(false)}
          onCreated={handleCreated}
          onLimit={(msg) => { setCreating(false); setUpgrade(msg) }}
        />
      )}

      {upgrade && <UpgradeModal message={upgrade} onClose={() => setUpgrade('')} />}
    </div>
  )
}
