import { useState } from 'react'
import { api } from '../../lib/api'

export default function CreateScriptCollectionModal({ onClose, onCreated, onLimit, onRateLimit }) {
  const [name, setName] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  async function handleSubmit(e) {
    e.preventDefault()
    if (!name.trim()) return
    setError('')
    setSaving(true)
    try {
      const { collection } = await api.post('/scripts', { name: name.trim() })
      onCreated(collection)
    } catch (err) {
      if (err.code === 'LIMIT_REACHED' && onLimit) { onLimit(err.message); return }
      if (err.code === 'RATE_LIMIT' && onRateLimit) { onRateLimit(err.message); return }
      setError(err.message || 'Could not create collection')
      setSaving(false)
    }
  }

  return (
    <div className="modal" onMouseDown={onClose}>
      <div className="modal__card" onMouseDown={(e) => e.stopPropagation()}>
        <h2 className="modal__title">New script collection</h2>
        <form className="auth-form" onSubmit={handleSubmit}>
          <div className="auth-field">
            <label htmlFor="collection-name">Name</label>
            <input
              id="collection-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Morning routine series"
              autoFocus
            />
          </div>
          {error && <p className="auth-error">{error}</p>}
          <div className="modal__actions">
            <button type="button" className="btn btn--ghost btn--sm" onClick={onClose} disabled={saving}>
              Cancel
            </button>
            <button type="submit" className="btn btn--primary btn--sm" disabled={saving || !name.trim()}>
              {saving ? 'Creating…' : 'Create collection'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
