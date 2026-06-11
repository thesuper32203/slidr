import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { api } from '../../lib/api'

const MAX_PAGES = 10

export default function ScriptCollectionDetailPage() {
  const { collectionId } = useParams()
  const navigate = useNavigate()

  const [collection, setCollection] = useState(null)
  const [scripts, setScripts] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const [editing, setEditing] = useState(false)
  const [nameDraft, setNameDraft] = useState('')
  const [notice, setNotice] = useState('')
  const [confirmDelete, setConfirmDelete] = useState(false)

  const [adding, setAdding] = useState(false)
  const [draft, setDraft] = useState('')
  const [saving, setSaving] = useState(false)

  const atLimit = scripts.length >= MAX_PAGES

  useEffect(() => {
    let active = true
    api.get(`/scripts/${collectionId}`)
      .then((data) => {
        if (!active) return
        setCollection(data.collection)
        setScripts(data.scripts || [])
      })
      .catch((e) => { if (active) setError(e.message) })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [collectionId])

  async function saveName() {
    const name = nameDraft.trim()
    if (!name || name === collection.name) { setEditing(false); return }
    try {
      const { collection: updated } = await api.patch(`/scripts/${collectionId}`, { name })
      setCollection(updated)
      setEditing(false)
    } catch (e) {
      setNotice(e.message)
    }
  }

  async function handleDelete() {
    try {
      await api.del(`/scripts/${collectionId}`)
      navigate('/dashboard/scripts')
    } catch (e) {
      setNotice(e.message)
      setConfirmDelete(false)
    }
  }

  async function saveScript(e) {
    e.preventDefault()
    const content = draft.trim()
    if (!content || saving) return
    setSaving(true)
    setNotice('')
    try {
      const { script } = await api.post(`/scripts/${collectionId}/pages`, { content })
      setScripts((prev) => [...prev, script])
      setDraft('')
      setAdding(false)
    } catch (e) {
      setNotice(e.message)
    } finally {
      setSaving(false)
    }
  }

  if (loading) return <div className="dash-page"><p className="dash-card__note">Loading…</p></div>
  if (error) return <div className="dash-page"><Link className="dash-back" to="/dashboard/scripts">← Scripts</Link><p className="auth-error">{error}</p></div>

  return (
    <div className="dash-page">
      <header className="dash-head dash-head--row">
        <div>
          <Link className="dash-back" to="/dashboard/scripts">← Scripts</Link>
          {editing ? (
            <input
              className="title-input"
              value={nameDraft}
              autoFocus
              onChange={(e) => setNameDraft(e.target.value)}
              onBlur={saveName}
              onKeyDown={(e) => { if (e.key === 'Enter') saveName(); if (e.key === 'Escape') setEditing(false) }}
            />
          ) : (
            <h1 className="title-edit" onClick={() => { setNameDraft(collection.name); setEditing(true) }} title="Click to rename">
              {collection.name}
            </h1>
          )}
          <p>{scripts.length}/{MAX_PAGES} pages</p>
        </div>
        <button className="btn btn--ghost btn--sm btn--danger" onClick={() => setConfirmDelete(true)}>
          Delete collection
        </button>
      </header>

      {notice && <p className="auth-error" style={{ marginTop: '14px' }}>{notice}</p>}

      <div className="script-list">
        {scripts.map((s) => (
          <article key={s.id} className="script-page">
            <div className="script-page__label">Page {s.position}</div>
            <div className="script-page__body">{s.content}</div>
          </article>
        ))}
      </div>

      {adding ? (
        <form className="script-add" onSubmit={saveScript}>
          <label className="script-add__label" htmlFor="script-text">Page {scripts.length + 1}</label>
          <textarea
            id="script-text"
            className="script-add__input"
            value={draft}
            autoFocus
            rows={6}
            placeholder="Write the script for this page…"
            onChange={(e) => setDraft(e.target.value)}
          />
          <div className="modal__actions">
            <button type="button" className="btn btn--ghost btn--sm" onClick={() => { setAdding(false); setDraft('') }} disabled={saving}>
              Cancel
            </button>
            <button type="submit" className="btn btn--primary btn--sm" disabled={saving || !draft.trim()}>
              {saving ? 'Saving…' : 'Save script'}
            </button>
          </div>
        </form>
      ) : (
        <div className="script-add-bar">
          <button
            className="btn btn--primary btn--sm"
            onClick={() => setAdding(true)}
            disabled={atLimit}
          >
            + Add script
          </button>
          {atLimit && <span className="dash-card__note">Maximum of {MAX_PAGES} pages reached.</span>}
        </div>
      )}

      {confirmDelete && (
        <div className="modal" onMouseDown={() => setConfirmDelete(false)}>
          <div className="modal__card" onMouseDown={(e) => e.stopPropagation()}>
            <h2 className="modal__title">Delete this collection?</h2>
            <p className="dash-card__note" style={{ marginBottom: '22px' }}>
              “{collection.name}” and all {scripts.length} of its pages will be permanently removed.
            </p>
            <div className="modal__actions">
              <button className="btn btn--ghost btn--sm" onClick={() => setConfirmDelete(false)}>Cancel</button>
              <button className="btn btn--sm btn--danger-solid" onClick={handleDelete}>Delete</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
