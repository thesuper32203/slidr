import { useState } from 'react'
import { api } from '../../lib/api'

export default function CreateAlbumModal({ onClose, onCreated, onLimit, onRateLimit }) {
  const [name, setName] = useState('')
  const [searchQuery, setSearchQuery] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  async function handleSubmit(e) {
    e.preventDefault()
    if (!name.trim()) return
    setError('')
    setSaving(true)
    try {
      const { album } = await api.post('/albums', {
        name: name.trim(),
        search_query: searchQuery.trim(),
      })
      onCreated(album)
    } catch (err) {
      if (err.code === 'LIMIT_REACHED' && onLimit) { onLimit(err.message); return }
      if (err.code === 'RATE_LIMIT' && onRateLimit) { onRateLimit(err.message); return }
      setError(err.message || 'Could not create album')
      setSaving(false)
    }
  }

  return (
    <div className="modal" onMouseDown={onClose}>
      <div className="modal__card" onMouseDown={(e) => e.stopPropagation()}>
        <h2 className="modal__title">New album</h2>
        <form className="auth-form" onSubmit={handleSubmit}>
          <div className="auth-field">
            <label htmlFor="album-name">Name</label>
            <input
              id="album-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Cozy bedroom ideas"
              autoFocus
            />
          </div>
          <div className="auth-field">
            <label htmlFor="album-query">Search query <span className="modal__optional">(optional)</span></label>
            <input
              id="album-query"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="e.g. cozy bedroom aesthetic"
            />
          </div>
          {error && <p className="auth-error">{error}</p>}
          <div className="modal__actions">
            <button type="button" className="btn btn--ghost btn--sm" onClick={onClose} disabled={saving}>
              Cancel
            </button>
            <button type="submit" className="btn btn--primary btn--sm" disabled={saving || !name.trim()}>
              {saving ? 'Creating…' : 'Create album'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
