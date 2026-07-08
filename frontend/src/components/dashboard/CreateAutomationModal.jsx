import { useEffect, useMemo, useState } from 'react'
import { api } from '../../lib/api'

// Local "YYYY-MM-DDTHH:mm" for a datetime-local min attr, ~5 min out so users
// can't pick a start time that's already past by the time they submit.
function localMin() {
  const d = new Date(Date.now() + 5 * 60_000)
  const pad = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
}

export default function CreateAutomationModal({ onClose, onCreated }) {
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
      onCreated?.()
      onClose()
    } catch (e) {
      setError(e.message || 'Failed to create automation')
    } finally {
      setSaving(false)
    }
  }

  const loading = albums === null || collections === null

  return (
    <div className="modal" onMouseDown={onClose}>
      <div className="modal__card schedule-modal" onMouseDown={(e) => e.stopPropagation()}>
        <h2 className="modal__title">New automation</h2>
        <p className="tiktok-post__msg">
          Pick an album and one or more scripts. A new slideshow posts once a day, rotating
          through the scripts and album photos in order.
        </p>

        {loading && <p className="tiktok-post__msg">Loading…</p>}

        {!loading && (
          <>
            <p className="dash-card__note" style={{ margin: '14px 0 8px' }}>Album</p>
            {albums.length === 0 && <p className="dash-card__note">No albums yet.</p>}
            <div className="tiktok-post__grid">
              {albums.map((a) => (
                <button
                  key={a.id}
                  type="button"
                  className={`tiktok-post__item${albumId === a.id ? ' is-selected' : ''}`}
                  onClick={() => setAlbumId(a.id)}
                >
                  {a.preview
                    ? <img src={a.preview} alt={a.name} loading="lazy" />
                    : <div className="tiktok-post__placeholder" />}
                  <span className="tiktok-post__name">{a.name}</span>
                </button>
              ))}
            </div>

            <p className="dash-card__note" style={{ margin: '18px 0 8px' }}>
              Scripts — click in the order you want them to rotate
            </p>
            {collections.length === 0 && <p className="dash-card__note">No scripts yet.</p>}
            <div className="tiktok-post__grid">
              {collections.map((c) => {
                const order = scriptOrder.indexOf(c.id)
                const isSel = order !== -1
                return (
                  <button
                    key={c.id}
                    type="button"
                    className={`tiktok-post__item${isSel ? ' is-selected' : ''}`}
                    onClick={() => toggleScript(c.id)}
                  >
                    <div className="tiktok-post__placeholder" />
                    <span className="tiktok-post__name">{c.name}</span>
                    <span className="tiktok-post__count">
                      {isSel ? `#${order + 1} · ` : ''}{c.page_count} pages
                    </span>
                  </button>
                )
              })}
            </div>

            <div className="schedule-modal__picks" style={{ marginTop: '18px' }}>
              <div className="schedule-modal__pick">
                <span className="schedule-modal__pickname">Start</span>
                <input
                  type="datetime-local"
                  className="schedule-modal__when"
                  min={min}
                  value={startAt}
                  onChange={(e) => setStartAt(e.target.value)}
                />
              </div>
              <div className="schedule-modal__pick">
                <span className="schedule-modal__pickname">Days in a row</span>
                <input
                  type="number"
                  className="schedule-modal__caption"
                  min={1}
                  max={90}
                  value={totalDays}
                  onChange={(e) => setTotalDays(e.target.value)}
                />
              </div>
            </div>

            <div className="schedule-modal__destination">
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

            {error && <p className="tiktok-post__error">{error}</p>}

            <div className="modal__actions">
              <button type="button" className="btn btn--ghost btn--sm" onClick={onClose} disabled={saving}>Cancel</button>
              <button type="button" className="btn btn--primary btn--sm" onClick={handleSave} disabled={saving}>
                {saving ? 'Creating…' : 'Create automation'}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  )
}
