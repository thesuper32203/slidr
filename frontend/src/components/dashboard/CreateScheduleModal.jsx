import { useEffect, useMemo, useState } from 'react'
import { api } from '../../lib/api'

// Local "YYYY-MM-DDTHH:mm" for a datetime-local min attr, ~5 min out so users
// can't pick a time that's already past by the time they submit.
function localMin() {
  const d = new Date(Date.now() + 5 * 60_000)
  const pad = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
}

export default function CreateScheduleModal({ onClose, onScheduled }) {
  const [status, setStatus] = useState(null) // null = loading tiktok status
  const [slideshows, setSlideshows] = useState(null)
  const [picks, setPicks] = useState(() => new Map()) // id -> { show, scheduledAt, caption }
  const [privacy, setPrivacy] = useState('draft') // 'draft' | 'public'
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const min = useMemo(localMin, [])

  useEffect(() => {
    api.get('/tiktok/status')
      .then((s) => {
        setStatus(s)
        if (s?.connected) {
          api.get('/slideshows')
            .then((d) => setSlideshows(d.slideshows || []))
            .catch(() => setSlideshows([]))
        }
      })
      .catch(() => setStatus({ connected: false }))
  }, [])

  function toggle(show) {
    setError('')
    setPicks((prev) => {
      const next = new Map(prev)
      if (next.has(show.id)) next.delete(show.id)
      else next.set(show.id, { show, scheduledAt: '', caption: show.name || '' })
      return next
    })
  }

  function update(id, field, value) {
    setPicks((prev) => {
      const next = new Map(prev)
      const cur = next.get(id)
      if (cur) next.set(id, { ...cur, [field]: value })
      return next
    })
  }

  async function handleSave() {
    const items = [...picks.values()]
    if (!items.length) return setError('Pick at least one slideshow.')
    if (items.some((p) => !p.scheduledAt)) return setError('Give every selected slideshow a date and time.')

    setSaving(true)
    setError('')
    try {
      await api.post('/scheduled-posts', {
        items: items.map((p) => ({
          slideshowId: p.show.id,
          scheduledAt: new Date(p.scheduledAt).toISOString(),
          caption: p.caption,
          privacy,
        })),
      })
      onScheduled?.()
      onClose()
    } catch (e) {
      setError(e.message || 'Failed to schedule posts')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="modal" onMouseDown={onClose}>
      <div className="modal__card schedule-modal" onMouseDown={(e) => e.stopPropagation()}>
        {status === null && <p className="tiktok-post__msg">Checking TikTok connection…</p>}

        {status && !status.connected && (
          <>
            <h2 className="modal__title">Connect TikTok to schedule</h2>
            <p className="tiktok-post__msg">
              Connect your TikTok account to schedule slideshows to auto-post.
            </p>
            <div className="modal__actions">
              <button type="button" className="btn btn--ghost btn--sm" onClick={onClose}>Cancel</button>
              <a className="btn btn--primary btn--sm" href="/api/tiktok/connect">Connect TikTok</a>
            </div>
          </>
        )}

        {status?.connected && (
          <>
            <h2 className="modal__title">Schedule posts</h2>
            <p className="tiktok-post__msg">Pick slideshows, then set a date &amp; time for each.</p>

            {slideshows === null && <p className="tiktok-post__msg">Loading your slideshows…</p>}
            {slideshows && slideshows.length === 0 && (
              <p className="tiktok-post__msg">You don’t have any slideshows yet.</p>
            )}

            {slideshows && slideshows.length > 0 && (
              <div className="tiktok-post__grid">
                {slideshows.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    className={`tiktok-post__item${picks.has(s.id) ? ' is-selected' : ''}`}
                    onClick={() => toggle(s)}
                  >
                    {s.thumbnail
                      ? <img src={s.thumbnail} alt={s.name} loading="lazy" />
                      : <div className="tiktok-post__placeholder" />}
                    <span className="tiktok-post__name">{s.name}</span>
                    <span className="tiktok-post__count">{s.slide_count} slides</span>
                  </button>
                ))}
              </div>
            )}

            {picks.size > 0 && (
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
                    ? 'Lands in your TikTok inbox — you finish posting in the app.'
                    : 'Posts live to your profile with TikTok auto-adding music. Requires a TikTok-approved (audited) app; otherwise it will fail with a notice. By posting you agree to TikTok’s Music Usage Confirmation.'}
                </p>
              </div>
            )}

            {picks.size > 0 && (
              <div className="schedule-modal__picks">
                {[...picks.values()].map(({ show, scheduledAt, caption }) => (
                  <div key={show.id} className="schedule-modal__pick">
                    <span className="schedule-modal__pickname">{show.name}</span>
                    <input
                      type="datetime-local"
                      className="schedule-modal__when"
                      min={min}
                      value={scheduledAt}
                      onChange={(e) => update(show.id, 'scheduledAt', e.target.value)}
                    />
                    <input
                      type="text"
                      className="schedule-modal__caption"
                      placeholder="Caption"
                      value={caption}
                      onChange={(e) => update(show.id, 'caption', e.target.value)}
                    />
                  </div>
                ))}
              </div>
            )}

            {error && <p className="tiktok-post__error">{error}</p>}

            <div className="modal__actions">
              <button type="button" className="btn btn--ghost btn--sm" onClick={onClose} disabled={saving}>Cancel</button>
              <button
                type="button"
                className="btn btn--primary btn--sm"
                onClick={handleSave}
                disabled={picks.size === 0 || saving}
              >
                {saving ? 'Scheduling…' : `Schedule ${picks.size || ''}`.trim()}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  )
}
