import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../../lib/api'
import EmptyState from '../../components/dashboard/EmptyState'
import CreateScriptCollectionModal from '../../components/dashboard/CreateScriptCollectionModal'
import UpgradeModal from '../../components/dashboard/UpgradeModal'
import { useLimits } from '../../lib/limits'

let collectionsCache = null

export function prefetchScripts() {
  if (collectionsCache !== null) return
  api.get('/scripts').then((data) => { collectionsCache = data.collections || [] }).catch(() => {})
}

export default function ScriptsPage() {
  const [collections, setCollections] = useState(collectionsCache || [])
  const [loading, setLoading] = useState(collectionsCache === null)
  const [error, setError] = useState('')
  const [creating, setCreating] = useState(false)
  const [upgrade, setUpgrade] = useState(false)
  const [rateLimitMsg, setRateLimitMsg] = useState('')
  const reached = useLimits()

  const ownCount = collections.filter((c) => !c.is_template).length

  function startCreate() {
    if (reached('scriptCollections', ownCount)) {
      setUpgrade(true)
      return
    }
    setCreating(true)
  }

  useEffect(() => {
    let active = true
    api.get('/scripts')
      .then((data) => {
        if (!active) return
        const fresh = data.collections || []
        const ids = fresh.map((c) => c.id).join(',')
        if (!collectionsCache || collectionsCache.map((c) => c.id).join(',') !== ids) {
          collectionsCache = fresh
          setCollections(fresh)
        }
      })
      .catch((e) => { if (active && collectionsCache === null) setError(e.message) })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [])

  function handleCreated(collection) {
    setCollections((prev) => {
      const next = [collection, ...prev]
      collectionsCache = next
      return next
    })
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
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <h3 style={{ margin: 0 }}>{c.name}</h3>
                  {c.is_template && (
                    <span style={{
                      fontSize: '12px', fontWeight: 600, letterSpacing: '0.04em',
                      padding: '2px 6px', borderRadius: '4px',
                      background: 'var(--surface-2)', color: 'var(--text-muted)',
                      flexShrink: 0,
                    }}>TEMPLATE</span>
                  )}
                </div>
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
