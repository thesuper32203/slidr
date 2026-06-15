import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { api } from '../../lib/api'

const STEPS = ['Select a script', 'Select pictures', 'Review', 'Preview']

export default function CreateSlideshowPage() {
  const navigate = useNavigate()

  const [step, setStep] = useState(0)

  const [collections, setCollections] = useState([])
  const [loadingScripts, setLoadingScripts] = useState(true)
  const [error, setError] = useState('')

  const [selectedScript, setSelectedScript] = useState(null)
  const [scriptPages, setScriptPages] = useState([])
  const [noScript, setNoScript] = useState(false)

  const [preview, setPreview] = useState(null)
  const [previewPages, setPreviewPages] = useState([])
  const [previewLoading, setPreviewLoading] = useState(false)

  const [albums, setAlbums] = useState([])
  const [loadingAlbums, setLoadingAlbums] = useState(false)
  const [openAlbum, setOpenAlbum] = useState(null)
  const [albumImages, setAlbumImages] = useState([])
  const [loadingImages, setLoadingImages] = useState(false)

  // ordered selection — picture N maps to script page N
  const [selected, setSelected] = useState([])

  const [building, setBuilding] = useState(false)
  const [result, setResult] = useState(null)
  const [name, setName] = useState('')

  const pageCount = selectedScript?.page_count || 0
  // Without a script, slides have no captions; cap picture count at the script max.
  const MAX_NO_SCRIPT_PICTURES = 10
  const maxPictures = noScript ? MAX_NO_SCRIPT_PICTURES : pageCount

  useEffect(() => {
    let active = true
    api.get('/scripts')
      .then((data) => { if (active) setCollections(data.collections || []) })
      .catch((e) => { if (active) setError(e.message) })
      .finally(() => { if (active) setLoadingScripts(false) })
    return () => { active = false }
  }, [])

  async function openPreview(c) {
    setPreview(c)
    setPreviewPages([])
    setPreviewLoading(true)
    try {
      const data = await api.get(`/scripts/${c.id}`)
      setPreviewPages(data.scripts || [])
    } catch (e) {
      setError(e.message)
    } finally {
      setPreviewLoading(false)
    }
  }

  function loadAlbumsOnce() {
    if (!albums.length) {
      setLoadingAlbums(true)
      api.get('/albums')
        .then((data) => setAlbums(data.albums || []))
        .catch((e) => setError(e.message))
        .finally(() => setLoadingAlbums(false))
    }
  }

  async function chooseScript(c) {
    setSelectedScript(c)
    setNoScript(false)
    setSelected([])
    setName(`Slideshow — ${c.name}`)
    setError('')
    try {
      const data = await api.get(`/scripts/${c.id}`)
      setScriptPages(data.scripts || [])
    } catch (e) {
      setScriptPages([])
    }
    loadAlbumsOnce()
    setStep(1)
  }

  function skipScript() {
    setSelectedScript(null)
    setNoScript(true)
    setScriptPages([])
    setSelected([])
    setName('Untitled slideshow')
    setError('')
    loadAlbumsOnce()
    setStep(1)
  }

  async function enterAlbum(a) {
    setOpenAlbum(a)
    setAlbumImages([])
    setLoadingImages(true)
    try {
      const data = await api.get(`/albums/${a.id}`)
      setAlbumImages(data.images || [])
    } catch (e) {
      setError(e.message)
    } finally {
      setLoadingImages(false)
    }
  }

  function togglePicture(img) {
    setSelected((prev) => {
      const idx = prev.findIndex((p) => p.id === img.id)
      if (idx !== -1) return prev.filter((p) => p.id !== img.id)
      if (prev.length >= maxPictures) return prev
      return [...prev, img]
    })
  }

  function move(idx, dir) {
    setSelected((prev) => {
      const next = [...prev]
      const swap = idx + dir
      if (swap < 0 || swap >= next.length) return prev
      ;[next[idx], next[swap]] = [next[swap], next[idx]]
      return next
    })
  }

  function selectedIndex(id) {
    return selected.findIndex((p) => p.id === id)
  }

  // With a script: pictures must exactly match page count. Without: any 1+.
  const canProceed = noScript ? selected.length > 0 : (selected.length === pageCount && pageCount > 0)

  async function buildSlideshow() {
    setBuilding(true)
    setError('')
    try {
      const data = await api.post('/slideshows', {
        ...(selectedScript ? { scriptId: selectedScript.id } : {}),
        pictureIds: selected.map((s) => s.id),
        name: name.trim(),
      })
      navigate(`/dashboard/slideshows/${data.slideshow.id}`)
    } catch (e) {
      setError(e.message)
    } finally {
      setBuilding(false)
    }
  }

  return (
    <div className="dash-page">
      <header className="dash-head dash-head--row">
        <div>
          <Link className="dash-back" to="/dashboard/slideshows">← Slideshows</Link>
          <h1>Create slideshow</h1>
          <p>Step {step + 1} of {STEPS.length} · {STEPS[step]}</p>
        </div>
      </header>

      <div style={{ display: 'flex', gap: '8px', margin: '4px 0 22px' }}>
        {STEPS.map((label, i) => (
          <div key={label} style={{
            flex: 1, height: '4px', borderRadius: '2px',
            background: i <= step ? 'var(--accent, #6c5ce7)' : 'var(--surface-2)',
          }} />
        ))}
      </div>

      {error && <p className="auth-error" style={{ marginBottom: '14px' }}>{error}</p>}

      {/* STEP 1 — Select a script */}
      {step === 0 && (
        <>
          <div style={{
            display: 'flex', alignItems: 'center', justifyContent: 'space-between',
            gap: '12px', flexWrap: 'wrap', marginBottom: '18px',
          }}>
            <p className="dash-card__note" style={{ margin: 0 }}>
              Pick a script, or skip to build a slideshow from pictures only (no captions).
            </p>
            <button className="btn btn--ghost btn--sm" onClick={skipScript}>Skip — no script</button>
          </div>
          {loadingScripts && <p className="dash-card__note">Loading…</p>}
          {!loadingScripts && collections.length === 0 && (
            <p className="dash-card__note">No script collections yet. Create one in the Scripts section first.</p>
          )}
          {!loadingScripts && collections.length > 0 && (
            <div className="album-grid">
              {collections.map((c) => (
                <div key={c.id} className="album-card-wrap">
                  <button
                    className="album-card"
                    style={selectedScript?.id === c.id ? { outline: '2px solid var(--accent, #6c5ce7)' } : undefined}
                    onClick={() => chooseScript(c)}
                  >
                    <div className="album-card__body">
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <h3 style={{ margin: 0, flex: 1 }}>{c.name}</h3>
                        {c.is_template && (
                          <span style={{
                            fontSize: '12px', fontWeight: 600, letterSpacing: '0.04em',
                            padding: '2px 6px', borderRadius: '4px',
                            background: 'var(--surface-2)', color: 'var(--text-muted)', flexShrink: 0,
                          }}>TEMPLATE</span>
                        )}
                        <span style={{ fontSize: '13px', color: 'var(--text-muted)', flexShrink: 0 }}>{c.page_count}/10</span>
                      </div>
                      <p style={{ marginTop: '8px' }}>
                        <span
                          role="button"
                          tabIndex={0}
                          onClick={(e) => { e.stopPropagation(); openPreview(c) }}
                          style={{ color: 'var(--accent, #6c5ce7)', cursor: 'pointer', fontSize: '13px' }}
                        >
                          Preview
                        </span>
                      </p>
                    </div>
                  </button>
                </div>
              ))}
            </div>
          )}
        </>
      )}

      {/* STEP 2 — Select pictures */}
      {step === 1 && (selectedScript || noScript) && (
        <>
          <div style={{
            display: 'flex', alignItems: 'center', justifyContent: 'space-between',
            gap: '12px', flexWrap: 'wrap', marginBottom: '18px',
          }}>
            <p className="dash-card__note" style={{ margin: 0 }}>
              Pick pictures in the order they should appear. Selected: <strong>{selected.length} / {maxPictures}</strong>
            </p>
            <div style={{ display: 'flex', gap: '8px' }}>
              <button className="btn btn--ghost btn--sm" onClick={() => setStep(0)}>Back</button>
              <button className="btn btn--primary btn--sm" disabled={!canProceed} onClick={() => setStep(2)}>
                Next
              </button>
            </div>
          </div>

          {selected.length > 0 && (
            <div style={{ display: 'flex', gap: '8px', overflowX: 'auto', paddingBottom: '8px', marginBottom: '18px' }}>
              {selected.map((img, i) => (
                <div key={img.id} style={{ flexShrink: 0, textAlign: 'center' }}>
                  <div style={{ position: 'relative', width: '72px', height: '72px' }}>
                    <img src={img.url} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: '6px' }} />
                    <span style={{
                      position: 'absolute', top: '-6px', left: '-6px', width: '20px', height: '20px',
                      borderRadius: '50%', background: 'var(--accent, #6c5ce7)', color: '#fff',
                      fontSize: '12px', fontWeight: 700, display: 'flex', alignItems: 'center', justifyContent: 'center',
                    }}>{i + 1}</span>
                  </div>
                  <div style={{ display: 'flex', gap: '2px', justifyContent: 'center', marginTop: '2px' }}>
                    <button className="btn btn--ghost btn--sm" style={{ padding: '0 6px' }} disabled={i === 0} onClick={() => move(i, -1)}>‹</button>
                    <button className="btn btn--ghost btn--sm" style={{ padding: '0 6px' }} disabled={i === selected.length - 1} onClick={() => move(i, 1)}>›</button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {!openAlbum && (
            <>
              {loadingAlbums && <p className="dash-card__note">Loading albums…</p>}
              {!loadingAlbums && albums.length === 0 && (
                <p className="dash-card__note">No albums yet. Add one in Collections first.</p>
              )}
              {!loadingAlbums && albums.length > 0 && (
                <div className="album-grid">
                  {albums.map((a) => (
                    <button key={a.id} className="album-card" onClick={() => enterAlbum(a)}>
                      <div className="album-card__cover" style={a.preview ? { backgroundImage: `url(${a.preview})` } : undefined} />
                      <div className="album-card__body">
                        <h3>{a.name}</h3>
                        {a.is_template && <p>Template</p>}
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </>
          )}

          {openAlbum && (
            <>
              <div style={{ marginBottom: '14px' }}>
                <span
                  role="button"
                  tabIndex={0}
                  className="dash-back"
                  style={{ cursor: 'pointer' }}
                  onClick={() => { setOpenAlbum(null); setAlbumImages([]) }}
                >
                  ← All albums
                </span>
                <h2 className="picture-section__head" style={{ marginTop: '6px' }}>{openAlbum.name}</h2>
              </div>
              {loadingImages && <p className="dash-card__note">Loading pictures…</p>}
              {!loadingImages && albumImages.length === 0 && (
                <p className="dash-card__note">This album has no pictures.</p>
              )}
              {!loadingImages && albumImages.length > 0 && (
                <div className="picture-grid">
                  {albumImages.map((img) => {
                    const order = selectedIndex(img.id)
                    const isSel = order !== -1
                    const full = !isSel && selected.length >= maxPictures
                    return (
                      <div
                        key={img.id}
                        className="picture"
                        onClick={() => !full && togglePicture(img)}
                        style={{
                          cursor: full ? 'not-allowed' : 'pointer',
                          opacity: full ? 0.45 : 1,
                          outline: isSel ? '3px solid var(--accent, #6c5ce7)' : 'none',
                          outlineOffset: '-3px', borderRadius: '8px',
                        }}
                      >
                        <img src={img.url} alt="" loading="lazy" />
                        {isSel && (
                          <span style={{
                            position: 'absolute', top: '8px', left: '8px', width: '24px', height: '24px',
                            borderRadius: '50%', background: 'var(--accent, #6c5ce7)', color: '#fff',
                            fontSize: '13px', fontWeight: 700, display: 'flex', alignItems: 'center', justifyContent: 'center',
                            zIndex: 2,
                          }}>{order + 1}</span>
                        )}
                      </div>
                    )
                  })}
                </div>
              )}
            </>
          )}
        </>
      )}

      {/* STEP 3 — Review */}
      {step === 2 && (selectedScript || noScript) && (
        <>
          <div style={{
            display: 'flex', alignItems: 'center', justifyContent: 'space-between',
            gap: '12px', flexWrap: 'wrap', marginBottom: '18px',
          }}>
            <p className="dash-card__note" style={{ margin: 0 }}>
              {selectedScript
                ? <><strong>{selectedScript.name}</strong> · {selected.length} picture{selected.length === 1 ? '' : 's'} mapped to {pageCount} page{pageCount === 1 ? '' : 's'}.</>
                : <><strong>No script</strong> · {selected.length} picture{selected.length === 1 ? '' : 's'}, no captions.</>}
            </p>
            <div style={{ display: 'flex', gap: '8px' }}>
              <button className="btn btn--ghost btn--sm" onClick={() => setStep(1)} disabled={building}>Back</button>
              <button
                className="btn btn--primary btn--sm"
                disabled={!canProceed || building || !name.trim()}
                onClick={buildSlideshow}
              >
                {building ? 'Building…' : 'Continue'}
              </button>
            </div>
          </div>

          <label style={{ display: 'block', marginBottom: '18px', maxWidth: '420px' }}>
            <span className="dash-card__note" style={{ display: 'block', marginBottom: '4px' }}>Slideshow name</span>
            <input
              className="input"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Name your slideshow"
              disabled={building}
              style={{ width: '100%' }}
            />
          </label>

          <div className="script-list">
            {selected.map((img, i) => (
              <article key={img.id} className="script-page" style={{ display: 'flex', gap: '14px', alignItems: 'flex-start' }}>
                <img src={img.url} alt="" style={{ width: '72px', height: '72px', objectFit: 'cover', borderRadius: '6px', flexShrink: 0 }} />
                <div style={{ flex: 1 }}>
                  <div className="script-page__label">Page {i + 1}</div>
                  <div className="script-page__body">{scriptPages[i]?.content || ''}</div>
                </div>
              </article>
            ))}
          </div>
        </>
      )}

      {/* STEP 4 — Preview rendered slideshow (9:16) */}
      {step === 3 && result && (
        <>
          <div style={{
            display: 'flex', alignItems: 'center', justifyContent: 'space-between',
            gap: '12px', flexWrap: 'wrap', marginBottom: '18px',
          }}>
            <p className="dash-card__note" style={{ margin: 0 }}>
              <strong>{result.name}</strong> · {result.slide_count} slide{result.slide_count === 1 ? '' : 's'} rendered.
            </p>
            <button
              className="btn btn--primary btn--sm"
              onClick={() => navigate(`/dashboard/slideshows/${result.id}`)}
            >
              View in Slideshows
            </button>
          </div>

          <div style={{
            display: 'grid', gap: '14px',
            gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))',
          }}>
            {result.slides.map((s) => (
              <div key={s.position} style={{
                position: 'relative', aspectRatio: '9 / 16', borderRadius: '10px',
                overflow: 'hidden', background: 'var(--surface-2)',
              }}>
                {s.image
                  ? <img src={s.image} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                  : <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%', fontSize: '12px', color: 'var(--text-muted)' }}>Failed</div>}
                <span style={{
                  position: 'absolute', top: '8px', left: '8px', width: '22px', height: '22px',
                  borderRadius: '50%', background: 'rgba(0,0,0,0.55)', color: '#fff',
                  fontSize: '12px', fontWeight: 700, display: 'flex', alignItems: 'center', justifyContent: 'center',
                }}>{s.position + 1}</span>
              </div>
            ))}
          </div>
        </>
      )}

      {/* Script preview overlay */}
      {preview && (
        <div className="modal" onMouseDown={() => setPreview(null)}>
          <div className="modal__card" onMouseDown={(e) => e.stopPropagation()} style={{ maxWidth: '520px', width: '90vw', maxHeight: '80vh', overflowY: 'auto' }}>
            <h2 className="modal__title">{preview.name}</h2>
            {previewLoading ? (
              <p className="dash-card__note">Loading…</p>
            ) : (
              <div className="script-list">
                {previewPages.map((p) => (
                  <article key={p.id} className="script-page">
                    <div className="script-page__label">Page {p.position}</div>
                    <div className="script-page__body">{p.content}</div>
                  </article>
                ))}
                {previewPages.length === 0 && <p className="dash-card__note">This script has no pages.</p>}
              </div>
            )}
            <div className="modal__actions" style={{ marginTop: '18px' }}>
              <button className="btn btn--ghost btn--sm" onClick={() => setPreview(null)}>Close</button>
              <button className="btn btn--primary btn--sm" onClick={() => { const c = preview; setPreview(null); chooseScript(c) }}>
                Use this script
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
