import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { api } from '../../lib/api'

// Local "YYYY-MM-DDTHH:mm" for a datetime-local min attr, ~5 min out so users
// can't pick a start time that's already past by the time they submit.
function localMin() {
  const d = new Date(Date.now() + 5 * 60_000)
  const pad = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
}

export default function CreateAutomationPage() {
  const navigate = useNavigate()

  const [albums, setAlbums] = useState(null)
  const [collections, setCollections] = useState(null)
  const [albumId, setAlbumId] = useState(null)
  const [scriptOrder, setScriptOrder] = useState([]) // ordered array of collection ids — rotation order
  const [startAt, setStartAt] = useState('')
  const [totalDays, setTotalDays] = useState(7)
  const [privacy, setPrivacy] = useState('draft')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const min = useMemo(localMin, [])

  useEffect(() => {
    api.get('/albums').then((d) => setAlbums(d.albums || [])).catch((e) => setError(e.message))
    api.get('/scripts').then((d) => setCollections(d.collections || [])).catch((e) => setError(e.message))
  }, [])

  function toggleScript(id) {
    setError('')
    setScriptOrder((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]))
  }

  async function handleSave() {
    if (!albumId) return setError('Pick an album.')
    if (scriptOrder.length === 0) return setError('Pick at least one script.')
    if (!startAt) return setError('Pick a start date and time.')
    const days = Number(totalDays)
    if (!Number.isInteger(days) || days < 1 || days > 90) return setError('Days must be between 1 and 90.')

    setSaving(true)
    setError('')
    try {
      await api.post('/automations', {
        albumId,
        scriptIds: scriptOrder,
        startAt: new Date(startAt).toISOString(),
        totalDays: days,
        privacy,
      })
      navigate('/dashboard/automation')
    } catch (e) {
      setError(e.message || 'Failed to create automation')
      setSaving(false)
    }
  }

  const loading = albums === null || collections === null

  return (
    <div className="dash-page">
      <header className="dash-head dash-head--row">
        <div>
          <Link className="dash-back" to="/dashboard/automation">← Automation</Link>
          <h1>New automation</h1>
          <p className="dash-head__sub">
            Pick an album and one or more scripts. A new slideshow posts once a day, rotating
            through the scripts and album photos in order.
          </p>
        </div>
      </header>

      {loading && <p className="dash-card__note">Loading…</p>}

      {!loading && (
        <>
          <p className="dash-card__note" style={{ margin: '0 0 8px' }}>Album</p>
          {albums.length === 0 && <p className="dash-card__note">No albums yet.</p>}
          <div className="album-grid">
            {albums.map((a) => (
              <button
                key={a.id}
                type="button"
                className="album-card"
                style={albumId === a.id ? { outline: '2px solid var(--accent, #6c5ce7)' } : undefined}
                onClick={() => setAlbumId(a.id)}
              >
                <div className="album-card__cover" style={a.preview ? { backgroundImage: `url(${a.preview})` } : undefined} />
                <div className="album-card__body">
                  <h3>{a.name}</h3>
                  {a.is_template && <p>Template</p>}
                </div>
              </button>
            ))}
          </div>

          <p className="dash-card__note" style={{ margin: '22px 0 8px' }}>
            Scripts — click in the order you want them to rotate
          </p>
          {collections.length === 0 && <p className="dash-card__note">No scripts yet.</p>}
          <div className="album-grid">
            {collections.map((c) => {
              const order = scriptOrder.indexOf(c.id)
              const isSel = order !== -1
              return (
                <button
                  key={c.id}
                  type="button"
                  className="album-card"
                  style={isSel ? { outline: '2px solid var(--accent, #6c5ce7)' } : undefined}
                  onClick={() => toggleScript(c.id)}
                >
                  <div className="album-card__body">
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <h3 style={{ margin: 0, flex: 1 }}>{c.name}</h3>
                      <span style={{ fontSize: '13px', color: 'var(--text-muted)', flexShrink: 0 }}>
                        {isSel ? `#${order + 1} · ` : ''}{c.page_count} pages
                      </span>
                    </div>
                  </div>
                </button>
              )
            })}
          </div>

          <div style={{
            display: 'flex', gap: '18px', flexWrap: 'wrap', marginTop: '24px', maxWidth: '520px',
          }}>
            <label style={{ flex: '1 1 220px' }}>
              <span className="dash-card__note" style={{ display: 'block', marginBottom: '4px' }}>Start</span>
              <input
                type="datetime-local"
                className="input"
                style={{ width: '100%' }}
                min={min}
                value={startAt}
                onChange={(e) => setStartAt(e.target.value)}
              />
            </label>
            <label style={{ flex: '1 1 140px' }}>
              <span className="dash-card__note" style={{ display: 'block', marginBottom: '4px' }}>Days in a row</span>
              <input
                type="number"
                className="input"
                style={{ width: '100%' }}
                min={1}
                max={90}
                value={totalDays}
                onChange={(e) => setTotalDays(e.target.value)}
              />
            </label>
          </div>

          <div className="schedule-modal__destination" style={{ marginTop: '18px', maxWidth: '520px' }}>
            <div className="schedule-toggle" role="radiogroup" aria-label="Where to post">
              <button
                type="button"
                className={`schedule-toggle__opt${privacy === 'draft' ? ' is-active' : ''}`}
                onClick={() => setPrivacy('draft')}
              >
                Send to drafts
              </button>
              <button
                type="button"
                className={`schedule-toggle__opt${privacy === 'public' ? ' is-active' : ''}`}
                onClick={() => setPrivacy('public')}
              >
                Post to public
              </button>
            </div>
            <p className="schedule-modal__hint">
              {privacy === 'draft'
                ? 'Every day’s post lands in your TikTok inbox — you finish posting in the app.'
                : 'Every day posts live to your profile with TikTok auto-adding music. Requires a TikTok-approved (audited) app; otherwise it will fail with a notice.'}
            </p>
          </div>

          {error && <p className="auth-error" style={{ marginTop: '14px' }}>{error}</p>}

          <div className="modal__actions" style={{ marginTop: '24px' }}>
            <Link className="btn btn--ghost btn--sm" to="/dashboard/automation">Cancel</Link>
            <button type="button" className="btn btn--primary btn--sm" onClick={handleSave} disabled={saving}>
              {saving ? 'Creating…' : 'Create automation'}
            </button>
          </div>
        </>
      )}
    </div>
  )
}
