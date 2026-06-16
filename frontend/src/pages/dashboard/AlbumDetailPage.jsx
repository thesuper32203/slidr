import JSZip from 'jszip'
import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { api } from '../../lib/api'
import UpgradeModal from '../../components/dashboard/UpgradeModal'
import { useLimits } from '../../lib/limits'

const ACCEPT = ['image/jpeg', 'image/png', 'image/webp']
const MAX_BYTES = 4 * 1024 * 1024

// Shared cache of album detail payloads ({ album, images }) keyed by album id,
// warmed by CollectionsPage so opening an album paints instantly.
export const albumDetailCache = new Map()

// Number of images byte-preloaded per album (~first 2 rows of the grid).
const WARM_COUNT = 10

export function prefetchAlbumDetail(albumId) {
  if (albumDetailCache.has(albumId)) return Promise.resolve(albumDetailCache.get(albumId))
  return api.get(`/albums/${albumId}`)
    .then((data) => {
      const entry = { album: data.album, images: data.images || [] }
      albumDetailCache.set(albumId, entry)
      // Light warm: preload only the first ~2 rows (grid is ~5 cols) so the
      // above-the-fold view is instant; the rest lazy-load when the album opens.
      for (const img of entry.images.slice(0, WARM_COUNT)) {
        if (img?.url) { const el = new Image(); el.src = img.url }
      }
      return entry
    })
    .catch(() => null)
}

export default function AlbumDetailPage() {
  const { albumId } = useParams()
  const navigate = useNavigate()

  const cached = albumDetailCache.get(albumId)
  const [album, setAlbum] = useState(cached?.album || null)
  const [images, setImages] = useState(cached?.images || [])
  const [loading, setLoading] = useState(!cached)
  const [error, setError] = useState('')

  const [editing, setEditing] = useState(false)
  const [nameDraft, setNameDraft] = useState('')
  const [dragOver, setDragOver] = useState(false)
  const [uploading, setUploading] = useState(null)
  const [notice, setNotice] = useState('')
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [confirmImg, setConfirmImg] = useState(null)
  const [upgrade, setUpgrade] = useState(false)
  const [downloadingAll, setDownloadingAll] = useState(false)
  const [previewImg, setPreviewImg] = useState(null)

  const fileInput = useRef(null)
  const folderInput = useRef(null)
  const reached = useLimits()

  useEffect(() => {
    if (!previewImg) return
    const onKey = (e) => { if (e.key === 'Escape') setPreviewImg(null) }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [previewImg])

  useEffect(() => {
    let active = true
    api.get(`/albums/${albumId}`)
      .then((data) => {
        const entry = { album: data.album, images: data.images || [] }
        albumDetailCache.set(albumId, entry)
        if (!active) return
        setAlbum(entry.album)
        setImages(entry.images)
      })
      .catch((e) => { if (active && !albumDetailCache.has(albumId)) setError(e.message) })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [albumId])

  async function saveName() {
    const name = nameDraft.trim()
    if (!name || name === album.name) { setEditing(false); return }
    try {
      const { album: updated } = await api.patch(`/albums/${albumId}`, { name })
      setAlbum(updated)
      albumDetailCache.set(albumId, { album: updated, images })
      setEditing(false)
    } catch (e) {
      setNotice(e.message)
    }
  }

  async function handleDelete() {
    try {
      await api.del(`/albums/${albumId}`)
      albumDetailCache.delete(albumId)
      navigate('/dashboard/collections')
    } catch (e) {
      setNotice(e.message)
      setConfirmDelete(false)
    }
  }

  async function uploadFiles(fileList) {
    const all = Array.from(fileList)
    const valid = all.filter((f) => ACCEPT.includes(f.type) && f.size <= MAX_BYTES)
    const rejected = all.length - valid.length
    if (!valid.length) {
      setNotice(rejected ? 'No supported images (JPG, PNG, WEBP under 4 MB).' : '')
      return
    }
    if (reached('imagesPerAlbum', images.length)) {
      setUpgrade(true)
      return
    }
    setNotice('')
    let done = 0
    const added = []
    let hitLimit = false
    for (const file of valid) {
      setUploading({ done, total: valid.length })
      try {
        const { image } = await api.upload(`/albums/${albumId}/images`, file)
        added.push(image)
      } catch (e) {
        if (e.code === 'LIMIT_REACHED') { hitLimit = true; setUpgrade(true); break }
        setNotice(`${file.name}: ${e.message}`)
      }
      done += 1
    }
    setImages((prev) => {
      const next = [...prev, ...added]
      if (album) albumDetailCache.set(albumId, { album, images: next })
      return next
    })
    setUploading(null)
    if (!hitLimit && rejected) setNotice(`${rejected} file(s) skipped — only JPG, PNG, WEBP under 4 MB.`)
  }

  async function deleteImage(img) {
    try {
      await api.del(`/images/${img.id}`)
      setImages((prev) => {
        const next = prev.filter((i) => i.id !== img.id)
        if (album) albumDetailCache.set(albumId, { album, images: next })
        return next
      })
      setConfirmImg(null)
    } catch (e) {
      setNotice(e.message)
      setConfirmImg(null)
    }
  }

  async function downloadImage(img) {
    try {
      const res = await fetch(img.url)
      const blob = await res.blob()
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `${img.id}.${(blob.type.split('/')[1] || 'jpg')}`
      document.body.appendChild(a)
      a.click()
      a.remove()
      URL.revokeObjectURL(url)
    } catch {
      setNotice('Download failed')
    }
  }

  async function downloadAll() {
    if (!images.length || downloadingAll) return
    setDownloadingAll(true)
    try {
      const zip = new JSZip()
      const folder = zip.folder(album.name)
      await Promise.all(images.map(async (img) => {
        const res = await fetch(img.url)
        const blob = await res.blob()
        const ext = blob.type.split('/')[1] || 'jpg'
        folder.file(`${img.id}.${ext}`, blob)
      }))
      const content = await zip.generateAsync({ type: 'blob' })
      const url = URL.createObjectURL(content)
      const a = document.createElement('a')
      a.href = url
      a.download = `${album.name}.zip`
      document.body.appendChild(a)
      a.click()
      a.remove()
      URL.revokeObjectURL(url)
    } catch {
      setNotice('Download failed')
    }
    setDownloadingAll(false)
  }

  function onDrop(e) {
    e.preventDefault()
    setDragOver(false)
    if (e.dataTransfer?.files?.length) uploadFiles(e.dataTransfer.files)
  }

  const isTemplate = album?.is_template

  if (loading) return <div className="dash-page"><p className="dash-card__note">Loading…</p></div>
  if (error) return <div className="dash-page"><Link className="dash-back" to="/dashboard/collections">← Collections</Link><p className="auth-error">{error}</p></div>

  return (
    <div className="dash-page">
      <header className="dash-head dash-head--row">
        <div>
          <Link className="dash-back" to="/dashboard/collections">← Collections</Link>
          {!isTemplate && editing ? (
            <input
              className="title-input"
              value={nameDraft}
              autoFocus
              onChange={(e) => setNameDraft(e.target.value)}
              onBlur={saveName}
              onKeyDown={(e) => { if (e.key === 'Enter') saveName(); if (e.key === 'Escape') setEditing(false) }}
            />
          ) : (
            <h1
              className={isTemplate ? undefined : 'title-edit'}
              onClick={isTemplate ? undefined : () => { setNameDraft(album.name); setEditing(true) }}
              title={isTemplate ? undefined : 'Click to rename'}
            >
              {album.name}
            </h1>
          )}
          {album.search_query && <p>{album.search_query}</p>}
        </div>
        {!isTemplate && (
          <button className="btn btn--ghost btn--sm btn--danger" onClick={() => setConfirmDelete(true)}>
            Delete album
          </button>
        )}
      </header>

      {isTemplate && (
        <div style={{
          padding: '10px 14px', marginBottom: '20px', borderRadius: '8px',
          background: 'var(--surface-2)', color: 'var(--text-muted)', fontSize: '14px',
        }}>
          This is a template album — images are read-only and available to all users.
        </div>
      )}

      {!isTemplate && (
      <div
        className={`dropzone${dragOver ? ' dropzone--over' : ''}`}
        onDragOver={(e) => { e.preventDefault(); setDragOver(true) }}
        onDragLeave={() => setDragOver(false)}
        onDrop={onDrop}
      >
        <div className="dropzone__mark">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
            <path d="M12 16V4M7 9l5-5 5 5" />
            <path d="M4 16v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2" />
          </svg>
        </div>
        <p className="dropzone__title">Drag &amp; drop images here</p>
        <p className="dropzone__hint">JPG, PNG or WEBP · up to 4 MB each</p>
        <div className="dropzone__actions">
          <button className="btn btn--primary btn--sm" onClick={() => fileInput.current?.click()}>Upload images</button>
          <button className="btn btn--ghost btn--sm" onClick={() => folderInput.current?.click()}>Import a folder</button>
        </div>
        <input
          ref={fileInput} type="file" hidden multiple
          accept="image/jpeg,image/png,image/webp"
          onChange={(e) => { uploadFiles(e.target.files); e.target.value = '' }}
        />
        <input
          ref={folderInput} type="file" hidden multiple webkitdirectory=""
          onChange={(e) => { uploadFiles(e.target.files); e.target.value = '' }}
        />
        {uploading && <p className="dropzone__progress">Uploading {uploading.done + 1} of {uploading.total}…</p>}
      </div>
      )}

      {notice && <p className="auth-error" style={{ marginTop: '14px' }}>{notice}</p>}

      <div className="picture-section">
        <div className="picture-section__head-row">
          <h2 className="picture-section__head">Pictures <span>{images.length}</span></h2>
          {images.length > 0 && (
            <button
              className="btn btn--ghost btn--sm"
              onClick={downloadAll}
              disabled={downloadingAll}
            >
              {downloadingAll ? 'Downloading…' : 'Download all'}
            </button>
          )}
        </div>
        {images.length === 0 ? (
          <p className="dash-card__note">No pictures yet. Upload some above to fill this album.</p>
        ) : (
          <div className="picture-grid">
            {images.map((img) => (
              <div key={img.id} className="picture" onClick={() => setPreviewImg(img)} style={{ cursor: 'zoom-in' }}>
                <img src={img.url} alt="" loading="lazy" />
                <div className="picture__overlay">
                  <button className="picture__btn" title="Download" onClick={(e) => { e.stopPropagation(); downloadImage(img) }}>
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                      <path d="M12 15V3M7 10l5 5 5-5" />
                      <path d="M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2" />
                    </svg>
                  </button>
                  {!isTemplate && (
                  <button className="picture__btn picture__btn--danger" title="Delete" onClick={(e) => { e.stopPropagation(); setConfirmImg(img) }}>
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                      <path d="M3 6h18M8 6V4a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2M6 6l1 14a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-14" />
                    </svg>
                  </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {confirmDelete && (
        <div className="modal" onMouseDown={() => setConfirmDelete(false)}>
          <div className="modal__card" onMouseDown={(e) => e.stopPropagation()}>
            <h2 className="modal__title">Delete this album?</h2>
            <p className="dash-card__note" style={{ marginBottom: '22px' }}>
              “{album.name}” and all {images.length} of its pictures will be permanently removed.
            </p>
            <div className="modal__actions">
              <button className="btn btn--ghost btn--sm" onClick={() => setConfirmDelete(false)}>Cancel</button>
              <button className="btn btn--sm btn--danger-solid" onClick={handleDelete}>Delete</button>
            </div>
          </div>
        </div>
      )}

      {confirmImg && (
        <div className="modal" onMouseDown={() => setConfirmImg(null)}>
          <div className="modal__card" onMouseDown={(e) => e.stopPropagation()}>
            <h2 className="modal__title">Delete this picture?</h2>
            <p className="dash-card__note" style={{ marginBottom: '22px' }}>
              This picture will be permanently removed from the album.
            </p>
            <div className="modal__actions">
              <button className="btn btn--ghost btn--sm" onClick={() => setConfirmImg(null)}>Cancel</button>
              <button className="btn btn--sm btn--danger-solid" onClick={() => deleteImage(confirmImg)}>Delete</button>
            </div>
          </div>
        </div>
      )}

      {upgrade && <UpgradeModal onClose={() => setUpgrade(false)} />}

      {previewImg && (
        <div
          style={{
            position: 'fixed', inset: 0, zIndex: 1000,
            background: 'rgba(0,0,0,0.85)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}
          onMouseDown={() => setPreviewImg(null)}
        >
          <button
            onMouseDown={(e) => e.stopPropagation()}
            onClick={() => setPreviewImg(null)}
            style={{
              position: 'absolute', top: '16px', right: '20px',
              background: 'none', border: 'none', color: '#fff',
              fontSize: '28px', cursor: 'pointer', lineHeight: 1, opacity: 0.8,
            }}
            title="Close"
          >
            ×
          </button>
          <img
            src={previewImg.url}
            alt=""
            onMouseDown={(e) => e.stopPropagation()}
            style={{
              maxWidth: '90vw', maxHeight: '90vh',
              objectFit: 'contain', borderRadius: '8px',
              boxShadow: '0 8px 40px rgba(0,0,0,0.6)',
            }}
          />
        </div>
      )}
    </div>
  )
}
