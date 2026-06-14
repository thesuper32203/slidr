import { useEffect, useRef, useState } from 'react'
import { api } from '../../lib/api'

const ACCEPT = ['image/jpeg', 'image/png', 'image/webp']
const MAX_BYTES = 4 * 1024 * 1024

export default function AdminPage() {
  const [templates, setTemplates] = useState([])
  const [loading, setLoading] = useState(true)
  const [forbidden, setForbidden] = useState(false)
  const [error, setError] = useState('')
  const [creating, setCreating] = useState(false)
  const [newName, setNewName] = useState('')
  const [selected, setSelected] = useState(null)
  const [selectedImages, setSelectedImages] = useState([])
  const [uploading, setUploading] = useState(null)
  const [notice, setNotice] = useState('')
  const fileInput = useRef(null)

  useEffect(() => {
    api.get('/admin/templates')
      .then((data) => setTemplates(data.templates || []))
      .catch((e) => {
        if (e.message?.includes('403') || e.status === 403) setForbidden(true)
        else setError(e.message)
      })
      .finally(() => setLoading(false))
  }, [])

  async function loadTemplate(t) {
    setNotice('')
    const data = await api.get(`/admin/templates/${t.id}`)
    setSelected(data.template)
    setSelectedImages(data.images || [])
  }

  async function createTemplate(e) {
    e.preventDefault()
    const name = newName.trim()
    if (!name) return
    try {
      const { template } = await api.post('/admin/templates', { name })
      setTemplates((prev) => [...prev, { ...template, image_count: 0, preview: null }])
      setNewName('')
      setCreating(false)
    } catch (err) {
      setNotice(err.message)
    }
  }

  async function deleteTemplate(id) {
    if (!confirm('Delete this template and all its images?')) return
    try {
      await api.del(`/admin/templates/${id}`)
      setTemplates((prev) => prev.filter((t) => t.id !== id))
      if (selected?.id === id) { setSelected(null); setSelectedImages([]) }
    } catch (err) {
      setNotice(err.message)
    }
  }

  async function deleteImage(img) {
    if (!selected) return
    if (!confirm('Delete this picture?')) return
    try {
      await api.del(`/admin/templates/${selected.id}/images/${img.id}`)
      setSelectedImages((prev) => prev.filter((i) => i.id !== img.id))
      setTemplates((prev) => prev.map((t) =>
        t.id === selected.id ? { ...t, image_count: Math.max(0, t.image_count - 1) } : t
      ))
    } catch (err) {
      setNotice(err.message)
    }
  }

  async function uploadFiles(fileList) {
    if (!selected) return
    const all = Array.from(fileList)
    const valid = all.filter((f) => ACCEPT.includes(f.type) && f.size <= MAX_BYTES)
    const rejected = all.length - valid.length
    if (!valid.length) { setNotice('No valid images (JPG, PNG, WEBP under 4 MB).'); return }
    setNotice('')
    let done = 0
    const added = []
    for (const file of valid) {
      setUploading({ done, total: valid.length })
      try {
        const { image } = await api.upload(`/admin/templates/${selected.id}/images`, file)
        added.push(image)
      } catch (err) {
        setNotice(`${file.name}: ${err.message}`)
      }
      done += 1
    }
    setSelectedImages((prev) => [...prev, ...added])
    setUploading(null)
    setTemplates((prev) => prev.map((t) =>
      t.id === selected.id ? { ...t, image_count: t.image_count + added.length } : t
    ))
    if (rejected) setNotice(`${rejected} file(s) skipped — only JPG, PNG, WEBP under 4 MB.`)
  }

  if (loading) return <div className="dash-page"><p className="dash-card__note">Loading…</p></div>
  if (forbidden) return <div className="dash-page"><p className="auth-error">Access denied.</p></div>
  if (error) return <div className="dash-page"><p className="auth-error">{error}</p></div>

  return (
    <div className="dash-page">
      <header className="dash-head dash-head--row">
        <div>
          <h1>Admin — Templates</h1>
          <p>Manage template albums visible to all users.</p>
        </div>
        <button className="btn btn--primary btn--sm" onClick={() => setCreating(true)}>+ New Template</button>
      </header>

      {notice && <p className="auth-error" style={{ marginBottom: '14px' }}>{notice}</p>}

      <div style={{ display: 'grid', gridTemplateColumns: selected ? '280px 1fr' : '1fr', gap: '24px' }}>
        <div>
          {templates.length === 0 && <p className="dash-card__note">No templates yet.</p>}
          {templates.map((t) => (
            <div
              key={t.id}
              onClick={() => loadTemplate(t)}
              style={{
                display: 'flex', alignItems: 'center', gap: '12px',
                padding: '10px 12px', marginBottom: '8px', borderRadius: '8px',
                cursor: 'pointer', border: selected?.id === t.id ? '2px solid var(--accent)' : '2px solid transparent',
                background: 'var(--surface)',
              }}
            >
              <div style={{
                width: '48px', height: '48px', borderRadius: '6px', flexShrink: 0,
                background: t.preview ? `url(${t.preview}) center/cover` : 'var(--surface-2)',
              }} />
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontWeight: 600, fontSize: '14px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{t.name}</div>
                <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>{t.image_count} images</div>
              </div>
              <button
                className="btn btn--ghost btn--sm btn--danger"
                style={{ flexShrink: 0, padding: '4px 8px', fontSize: '12px' }}
                onClick={(e) => { e.stopPropagation(); deleteTemplate(t.id) }}
              >Delete</button>
            </div>
          ))}
        </div>

        {selected && (
          <div>
            <div className="dash-head dash-head--row" style={{ marginBottom: '16px' }}>
              <h2 style={{ margin: 0 }}>{selected.name}</h2>
              <div style={{ display: 'flex', gap: '8px' }}>
                <button className="btn btn--primary btn--sm" onClick={() => fileInput.current?.click()}>
                  {uploading ? `Uploading ${uploading.done + 1}/${uploading.total}…` : 'Upload images'}
                </button>
                <input
                  ref={fileInput} type="file" hidden multiple
                  accept="image/jpeg,image/png,image/webp"
                  onChange={(e) => { uploadFiles(e.target.files); e.target.value = '' }}
                />
              </div>
            </div>

            {selectedImages.length === 0 ? (
              <p className="dash-card__note">No images yet. Upload some above.</p>
            ) : (
              <div className="picture-grid">
                {selectedImages.map((img) => (
                  <div key={img.id} className="picture">
                    <img src={img.url} alt="" loading="lazy" />
                    <div className="picture__overlay">
                      <button className="picture__btn picture__btn--danger" title="Delete" onClick={() => deleteImage(img)}>
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                          <path d="M3 6h18M8 6V4a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2M6 6l1 14a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-14" />
                        </svg>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {creating && (
        <div className="modal" onMouseDown={() => setCreating(false)}>
          <div className="modal__card" onMouseDown={(e) => e.stopPropagation()}>
            <h2 className="modal__title">New Template Album</h2>
            <form onSubmit={createTemplate}>
              <input
                className="input"
                placeholder="e.g. Food Template"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                autoFocus
                style={{ width: '100%', marginBottom: '16px' }}
              />
              <div className="modal__actions">
                <button type="button" className="btn btn--ghost btn--sm" onClick={() => setCreating(false)}>Cancel</button>
                <button type="submit" className="btn btn--primary btn--sm">Create</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
