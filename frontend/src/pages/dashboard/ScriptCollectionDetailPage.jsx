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
  const [titleDraft, setTitleDraft] = useState('')
  const [subtitleDraft, setSubtitleDraft] = useState('')
  const [saving, setSaving] = useState(false)
  const [using, setUsing] = useState(false)

  const [editingId, setEditingId] = useState(null)
  const [editTitle, setEditTitle] = useState('')
  const [editSubtitle, setEditSubtitle] = useState('')
  const [savingEdit, setSavingEdit] = useState(false)
  const [deletePage, setDeletePage] = useState(null)
  const [deleting, setDeleting] = useState(false)

  const isTemplate = collection?.is_template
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

  async function useTemplate() {
    if (using) return
    setUsing(true)
    setNotice('')
    try {
      const { collection: copy } = await api.post(`/scripts/${collectionId}/use`)
      navigate(`/dashboard/scripts/${copy.id}`)
    } catch (e) {
      setNotice(e.message)
      setUsing(false)
    }
  }

  async function saveScript(e) {
    e.preventDefault()
    const title = titleDraft.trim()
    if (!title || saving) return
    const subtitle = subtitleDraft.trim()
    // The renderer splits title/subtitle on the first blank line; title-only
    // pages stay single-tier, matching legacy behavior.
    const content = subtitle ? `${title}\n\n${subtitle}` : title
    setSaving(true)
    setNotice('')
    try {
      const { script } = await api.post(`/scripts/${collectionId}/pages`, { content })
      setScripts((prev) => [...prev, script])
      setTitleDraft('')
      setSubtitleDraft('')
      setAdding(false)
    } catch (e) {
      setNotice(e.message)
    } finally {
      setSaving(false)
    }
  }

  function startEdit(s) {
    const [title, ...rest] = String(s.content || '').split('\n\n')
    setEditingId(s.id)
    setEditTitle(title)
    setEditSubtitle(rest.join('\n\n'))
    setNotice('')
  }

  async function saveEdit(e) {
    e.preventDefault()
    const title = editTitle.trim()
    if (!title || savingEdit) return
    const subtitle = editSubtitle.trim()
    const content = subtitle ? `${title}\n\n${subtitle}` : title
    setSavingEdit(true)
    setNotice('')
    try {
      const { script } = await api.patch(`/scripts/${collectionId}/pages/${editingId}`, { content })
      setScripts((prev) => prev.map((p) => (p.id === script.id ? script : p)))
      setEditingId(null)
    } catch (e) {
      setNotice(e.message)
    } finally {
      setSavingEdit(false)
    }
  }

  async function handleDeletePage() {
    if (!deletePage || deleting) return
    setDeleting(true)
    setNotice('')
    try {
      const { scripts: next } = await api.del(`/scripts/${collectionId}/pages/${deletePage.id}`)
      setScripts(next || [])
      if (editingId === deletePage.id) setEditingId(null)
      setDeletePage(null)
    } catch (e) {
      setNotice(e.message)
    } finally {
      setDeleting(false)
    }
  }

  if (loading) return <div className="dash-page"><p className="dash-card__note">Loading…</p></div>
  if (error) return <div className="dash-page"><Link className="dash-back" to="/dashboard/scripts">← Scripts</Link><p className="auth-error">{error}</p></div>

  return (
    <div className="dash-page">
      <header className="dash-head dash-head--row">
        <div>
          <Link className="dash-back" to="/dashboard/scripts">← Scripts</Link>
          {editing && !isTemplate ? (
            <input
              className="title-input"
              value={nameDraft}
              autoFocus
              onChange={(e) => setNameDraft(e.target.value)}
              onBlur={saveName}
              onKeyDown={(e) => { if (e.key === 'Enter') saveName(); if (e.key === 'Escape') setEditing(false) }}
            />
          ) : isTemplate ? (
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <h1 style={{ margin: 0 }}>{collection.name}</h1>
              <span style={{
                fontSize: '12px', fontWeight: 600, letterSpacing: '0.04em',
                padding: '2px 6px', borderRadius: '4px',
                background: 'var(--surface-2)', color: 'var(--text-muted)',
              }}>TEMPLATE</span>
            </div>
          ) : (
            <h1 className="title-edit" onClick={() => { setNameDraft(collection.name); setEditing(true) }} title="Click to rename">
              {collection.name}
            </h1>
          )}
          <p>{scripts.length}/{MAX_PAGES} pages{isTemplate && ' · read-only template'}</p>
        </div>
        {isTemplate ? (
          <button className="btn btn--primary btn--sm" onClick={useTemplate} disabled={using}>
            {using ? 'Copying…' : 'Use this template'}
          </button>
        ) : (
          <button className="btn btn--ghost btn--sm btn--danger" onClick={() => setConfirmDelete(true)}>
            Delete collection
          </button>
        )}
      </header>

      {notice && <p className="auth-error" style={{ marginTop: '14px' }}>{notice}</p>}

      <div className="script-list">
        {scripts.map((s) => {
          const [title, ...rest] = String(s.content || '').split('\n\n')
          const subtitle = rest.join('\n\n')
          return (
            <article key={s.id} className="script-page">
              <div style={{ display: 'flex', alignItems: 'flex-start', gap: '12px' }}>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div className="script-page__label">Page {s.position}</div>
                  <div className="script-page__body">{title}</div>
                  {subtitle && (
                    <div className="dash-card__note" style={{ marginTop: '6px', whiteSpace: 'pre-wrap' }}>{subtitle}</div>
                  )}
                </div>
                {!isTemplate && (
                  <div style={{ display: 'flex', gap: '6px', flexShrink: 0 }}>
                    <button className="btn btn--ghost btn--sm" onClick={() => startEdit(s)}>Edit</button>
                    <button className="btn btn--ghost btn--sm btn--danger" onClick={() => setDeletePage(s)}>Delete</button>
                  </div>
                )}
              </div>
            </article>
          )
        })}
      </div>

      {isTemplate ? (
        <div className="script-add-bar">
          <button className="btn btn--primary btn--sm" onClick={useTemplate} disabled={using}>
            {using ? 'Copying…' : 'Use this template'}
          </button>
          <span className="dash-card__note">Copy this template to your collections to edit it.</span>
        </div>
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

      {adding && (
        <div className="modal" onMouseDown={() => { setAdding(false); setTitleDraft(''); setSubtitleDraft('') }}>
          <div className="modal__card" onMouseDown={(e) => e.stopPropagation()}>
            <h2 className="modal__title">Page {scripts.length + 1}</h2>
            <form onSubmit={saveScript}>
              <input
                id="script-title"
                className="script-add__input"
                value={titleDraft}
                autoFocus
                placeholder="Title (big text)…"
                onChange={(e) => setTitleDraft(e.target.value)}
              />
              <textarea
                id="script-subtitle"
                className="script-add__input"
                value={subtitleDraft}
                rows={4}
                placeholder="Subtitle (smaller text — optional)…"
                onChange={(e) => setSubtitleDraft(e.target.value)}
                style={{ marginTop: '8px' }}
              />
              <div className="modal__actions">
                <button type="button" className="btn btn--ghost btn--sm" onClick={() => { setAdding(false); setTitleDraft(''); setSubtitleDraft('') }} disabled={saving}>
                  Cancel
                </button>
                <button type="submit" className="btn btn--primary btn--sm" disabled={saving || !titleDraft.trim()}>
                  {saving ? 'Saving…' : 'Save script'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {editingId && (
        <div className="modal" onMouseDown={() => { if (!savingEdit) setEditingId(null) }}>
          <div className="modal__card" onMouseDown={(e) => e.stopPropagation()}>
            <h2 className="modal__title">Edit page</h2>
            <form onSubmit={saveEdit}>
              <input
                className="script-add__input"
                value={editTitle}
                autoFocus
                placeholder="Title (big text)…"
                onChange={(e) => setEditTitle(e.target.value)}
                style={{ width: '100%' }}
              />
              <textarea
                className="script-add__input"
                value={editSubtitle}
                rows={4}
                placeholder="Subtitle (smaller text — optional)…"
                onChange={(e) => setEditSubtitle(e.target.value)}
                style={{ width: '100%', marginTop: '8px' }}
              />
              <div className="modal__actions">
                <button type="button" className="btn btn--ghost btn--sm" onClick={() => setEditingId(null)} disabled={savingEdit}>
                  Cancel
                </button>
                <button type="submit" className="btn btn--primary btn--sm" disabled={savingEdit || !editTitle.trim()}>
                  {savingEdit ? 'Saving…' : 'Save changes'}
                </button>
              </div>
            </form>
          </div>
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

      {deletePage && (
        <div className="modal" onMouseDown={() => !deleting && setDeletePage(null)}>
          <div className="modal__card" onMouseDown={(e) => e.stopPropagation()}>
            <h2 className="modal__title">Delete page {deletePage.position}?</h2>
            <p className="dash-card__note" style={{ marginBottom: '22px' }}>
              This page will be removed and the remaining pages will be renumbered.
            </p>
            <div className="modal__actions">
              <button className="btn btn--ghost btn--sm" onClick={() => setDeletePage(null)} disabled={deleting}>Cancel</button>
              <button className="btn btn--sm btn--danger-solid" onClick={handleDeletePage} disabled={deleting}>
                {deleting ? 'Deleting…' : 'Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
