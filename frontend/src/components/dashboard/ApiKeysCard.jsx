import { useEffect, useState } from 'react'
import { api } from '../../lib/api'

export default function ApiKeysCard() {
  const [keys, setKeys] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [naming, setNaming] = useState(false)
  const [name, setName] = useState('')
  const [saving, setSaving] = useState(false)
  const [revealed, setRevealed] = useState(null)
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    let active = true
    api.get('/api-keys')
      .then((d) => { if (active) setKeys(d.keys || []) })
      .catch((e) => { if (active) setError(e.message) })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [])

  async function createKey(e) {
    e.preventDefault()
    setSaving(true)
    setError('')
    try {
      const { key, apiKey } = await api.post('/api-keys', { name: name.trim() })
      setKeys((prev) => [apiKey, ...prev])
      setRevealed(key)
      setNaming(false)
      setName('')
    } catch (err) {
      setError(err.message)
    } finally {
      setSaving(false)
    }
  }

  async function revoke(id) {
    try {
      await api.del(`/api-keys/${id}`)
      setKeys((prev) => prev.filter((k) => k.id !== id))
    } catch (e) {
      setError(e.message)
    }
  }

  function copyKey() {
    navigator.clipboard?.writeText(revealed)
    setCopied(true)
    setTimeout(() => setCopied(false), 1500)
  }

  return (
    <section className="dash-card">
      <div className="dash-card__head">
        <h2>API keys</h2>
        <span title={keys.length >= 4 ? 'You created too many keys, delete one to get a new key' : undefined} style={{ display: 'inline-block' }}>
          <button
            className="btn btn--primary btn--sm"
            onClick={() => setNaming(true)}
            disabled={keys.length >= 4}
            style={keys.length >= 4 ? { pointerEvents: 'none', opacity: 0.4 } : undefined}
          >Create key</button>
        </span>
      </div>
      <p className="dash-card__note" style={{ marginBottom: '18px' }}>
        Authenticate requests to the slidr API with a key sent as <code>Authorization: Bearer sk_…</code>
      </p>

      {error && <p className="auth-error">{error}</p>}

      {loading ? (
        <p className="dash-card__note">Loading…</p>
      ) : keys.length === 0 ? (
        <p className="dash-card__note">No API keys yet.</p>
      ) : (
        <table className="key-table">
          <thead>
            <tr><th>Name</th><th>Key</th><th>Created</th><th></th></tr>
          </thead>
          <tbody>
            {keys.map((k) => (
              <tr key={k.id}>
                <td>{k.name}</td>
                <td className="key-table__mono">{k.prefix}••••••••</td>
                <td>{new Date(k.created_at).toLocaleDateString()}</td>
                <td><button className="btn btn--ghost btn--sm" onClick={() => revoke(k.id)}>Revoke</button></td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      {naming && (
        <div className="modal" onMouseDown={() => !saving && setNaming(false)}>
          <div className="modal__card" onMouseDown={(e) => e.stopPropagation()}>
            <h2 className="modal__title">New API key</h2>
            <form className="auth-form" onSubmit={createKey}>
              <div className="auth-field">
                <label htmlFor="key-name">Name</label>
                <input
                  id="key-name" value={name} autoFocus
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. MCP server"
                />
              </div>
              <div className="modal__actions">
                <button type="button" className="btn btn--ghost btn--sm" onClick={() => setNaming(false)} disabled={saving}>Cancel</button>
                <button type="submit" className="btn btn--primary btn--sm" disabled={saving}>{saving ? 'Creating…' : 'Create key'}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {revealed && (
        <div className="modal" onMouseDown={() => setRevealed(null)}>
          <div className="modal__card" onMouseDown={(e) => e.stopPropagation()}>
            <h2 className="modal__title">Your new API key</h2>
            <p className="dash-card__note" style={{ marginBottom: '16px' }}>
              Copy it now — for security, it won’t be shown again.
            </p>
            <div className="key-reveal">
              <code>{revealed}</code>
              <button className="btn btn--ghost btn--sm" onClick={copyKey}>{copied ? 'Copied' : 'Copy'}</button>
            </div>
            <div className="modal__actions">
              <button className="btn btn--primary btn--sm" onClick={() => setRevealed(null)}>Done</button>
            </div>
          </div>
        </div>
      )}
    </section>
  )
}
