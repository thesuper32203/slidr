import JSZip from 'jszip'
import { useEffect, useState, useCallback } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../../lib/api'
import EmptyState from '../../components/dashboard/EmptyState'

let slideshowsCache = null
const slideshowDetailsCache = {}

function preloadImages(slides) {
  slides.forEach((slide) => {
    const img = new Image()
    img.src = slide.image
  })
}

export function prefetchSlideshows() {
  if (slideshowsCache !== null) return
  api.get('/slideshows').then((data) => { slideshowsCache = data.slideshows || [] }).catch(() => {})
}

export default function SlideshowsPage() {
  const [slideshows, setSlideshows] = useState(slideshowsCache || [])
  const [loading, setLoading] = useState(slideshowsCache === null)
  const [error, setError] = useState('')
  const [confirm, setConfirm] = useState(null)
  const [deleting, setDeleting] = useState(false)
  const [downloading, setDownloading] = useState(null)

  const [preview, setPreview] = useState(null)
  const [previewIdx, setPreviewIdx] = useState(0)
  const [previewLoading, setPreviewLoading] = useState(false)

  useEffect(() => {
    let active = true
    api.get('/slideshows')
      .then((data) => {
        if (!active) return
        const fresh = data.slideshows || []
        const ids = fresh.map((s) => s.id).join(',')
        if (!slideshowsCache || slideshowsCache.map((s) => s.id).join(',') !== ids) {
          slideshowsCache = fresh
          setSlideshows(fresh)
        }
        fresh.forEach((s) => {
          if (!slideshowDetailsCache[s.id]) {
            api.get(`/slideshows/${s.id}`).then((d) => {
              slideshowDetailsCache[s.id] = d.slideshow
              preloadImages(d.slideshow.slides || [])
            }).catch(() => {})
          }
        })
      })
      .catch((e) => { if (active && slideshowsCache === null) setError(e.message) })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [])

  async function openPreview(s) {
    const cached = slideshowDetailsCache[s.id]
    if (cached) {
      setPreview({ id: s.id, name: s.name, slides: cached.slides || [] })
      setPreviewIdx(0)
      preloadImages(cached.slides || [])
      return
    }
    setPreviewLoading(true)
    setPreview({ id: s.id, name: s.name, slides: [] })
    setPreviewIdx(0)
    try {
      const data = await api.get(`/slideshows/${s.id}`)
      slideshowDetailsCache[s.id] = data.slideshow
      setPreview({ id: s.id, name: s.name, slides: data.slideshow.slides || [] })
      preloadImages(data.slideshow.slides || [])
    } catch (e) {
      setError(e.message)
      setPreview(null)
    } finally {
      setPreviewLoading(false)
    }
  }

  function closePreview() {
    setPreview(null)
    setPreviewIdx(0)
  }

  const prevSlide = useCallback(() => {
    setPreviewIdx((i) => Math.max(0, i - 1))
  }, [])

  const nextSlide = useCallback(() => {
    setPreviewIdx((i) => preview ? Math.min(preview.slides.length - 1, i + 1) : i)
  }, [preview])

  useEffect(() => {
    if (!preview) return
    function onKey(e) {
      if (e.key === 'ArrowLeft')  prevSlide()
      if (e.key === 'ArrowRight') nextSlide()
      if (e.key === 'Escape')     closePreview()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [preview, prevSlide, nextSlide])

  async function downloadSlideshow(s) {
    setDownloading(s.id)
    setError('')
    try {
      let slides = slideshowDetailsCache[s.id]?.slides
      if (!slides) {
        const data = await api.get(`/slideshows/${s.id}`)
        slideshowDetailsCache[s.id] = data.slideshow
        slides = data.slideshow.slides || []
      }
      if (!slides.length) throw new Error('No slides to download')
      const zip = new JSZip()
      const folder = zip.folder(s.name || 'slideshow')
      await Promise.all(slides.map(async (slide) => {
        const res = await fetch(slide.image)
        const blob = await res.blob()
        const ext = blob.type.split('/')[1] || 'jpg'
        folder.file(`${String(slide.position + 1).padStart(2, '0')}.${ext}`, blob)
      }))
      const content = await zip.generateAsync({ type: 'blob' })
      const url = URL.createObjectURL(content)
      const a = document.createElement('a')
      a.href = url
      a.download = `${(s.name || 'slideshow').replace(/[^a-z0-9-_ ]/gi, '').trim() || 'slideshow'}.zip`
      document.body.appendChild(a)
      a.click()
      a.remove()
      URL.revokeObjectURL(url)
    } catch (e) {
      setError(e.message)
    } finally {
      setDownloading(null)
    }
  }

  async function handleDelete() {
    if (!confirm) return
    setDeleting(true)
    try {
      await api.del(`/slideshows/${confirm.id}`)
      setSlideshows((prev) => {
        const next = prev.filter((s) => s.id !== confirm.id)
        slideshowsCache = next
        return next
      })
      setConfirm(null)
    } catch (e) {
      setError(e.message)
    } finally {
      setDeleting(false)
    }
  }

  const currentSlide = preview?.slides[previewIdx]

  return (
    <div className="dash-page">
      <header className="dash-head dash-head--row">
        <div>
          <p className="dash-eyebrow">Library</p>
          <h1>Slideshows</h1>
          <p>Every slideshow you've generated. Each one holds the slides built for a single prompt.</p>
        </div>
        <Link className="btn btn--primary btn--sm" to="/dashboard/slideshows/create">
          + Create slideshow
        </Link>
      </header>

      {loading && <p className="dash-card__note">Loading…</p>}
      {error && !loading && <p className="auth-error">{error}</p>}

      {!loading && !error && slideshows.length === 0 && (
        <EmptyState
          title="No slideshows yet"
          message="Slideshows are built by your MCP from a prompt. When one is ready, it'll appear here."
        />
      )}

      {!loading && slideshows.length > 0 && (
        <div className="album-grid">
          {slideshows.map((s) => (
            <div key={s.id} className="album-card-wrap">
              <button className="album-card" onClick={() => openPreview(s)}>
                <div className="album-card__cover" style={s.thumbnail ? { backgroundImage: `url(${s.thumbnail})` } : undefined} />
                <div className="album-card__body">
                  <h3>{s.name}</h3>
                  <p>{s.slide_count} slide{s.slide_count === 1 ? '' : 's'}</p>
                </div>
              </button>
              <button
                className="album-card__download"
                title="Download slideshow (.zip)"
                disabled={downloading === s.id}
                onClick={(e) => { e.preventDefault(); downloadSlideshow(s) }}
              >
                {downloading === s.id ? (
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="spin">
                    <path d="M21 12a9 9 0 1 1-6.219-8.56" />
                  </svg>
                ) : (
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                    <path d="M12 3v12m0 0l-4-4m4 4l4-4M5 21h14" />
                  </svg>
                )}
              </button>
              <button
                className="album-card__delete"
                title="Delete slideshow"
                onClick={(e) => { e.preventDefault(); setConfirm(s) }}
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                  <path d="M3 6h18M8 6V4a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2M6 6l1 14a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-14" />
                </svg>
              </button>
            </div>
          ))}
        </div>
      )}

      {confirm && (
        <div className="modal" onMouseDown={() => !deleting && setConfirm(null)}>
          <div className="modal__card" onMouseDown={(e) => e.stopPropagation()}>
            <h2 className="modal__title">Delete this slideshow?</h2>
            <p className="dash-card__note" style={{ marginBottom: '22px' }}>
              "{confirm.name}" and all {confirm.slide_count} of its slides will be permanently removed.
            </p>
            <div className="modal__actions">
              <button className="btn btn--ghost btn--sm" disabled={deleting} onClick={() => setConfirm(null)}>Cancel</button>
              <button className="btn btn--sm btn--danger-solid" disabled={deleting} onClick={handleDelete}>
                {deleting ? 'Deleting…' : 'Delete'}
              </button>
            </div>
          </div>
        </div>
      )}

      {preview && (
        <div className="tiktok-overlay" onMouseDown={closePreview}>
          <div className="tiktok-scene" onMouseDown={(e) => e.stopPropagation()}>
            <button
              className="tiktok-arrow tiktok-arrow--left"
              disabled={previewIdx === 0}
              onClick={prevSlide}
            >‹</button>

            <div className="tiktok-frame">
              {previewLoading ? (
                <div className="tiktok-frame__empty">Loading…</div>
              ) : currentSlide ? (
                <>
                  <img className="tiktok-frame__img" src={currentSlide.image} alt="" />
                  {currentSlide.caption && (
                    <div className="tiktok-frame__caption">{currentSlide.caption}</div>
                  )}
                </>
              ) : (
                <div className="tiktok-frame__empty">No slides</div>
              )}
              {!previewLoading && preview.slides.length > 0 && (
                <div className="tiktok-frame__counter">
                  {previewIdx + 1} / {preview.slides.length}
                </div>
              )}
            </div>

            <button
              className="tiktok-arrow tiktok-arrow--right"
              disabled={previewIdx >= preview.slides.length - 1}
              onClick={nextSlide}
            >›</button>

            <button className="tiktok-close" onClick={closePreview}>×</button>
          </div>
        </div>
      )}
    </div>
  )
}
