import { useEffect, useState } from 'react'
import { api } from '../../lib/api'

export default function PostToTikTokModal({ onClose }) {
  const [status, setStatus] = useState(null) // null = loading
  const [slideshows, setSlideshows] = useState(null)
  const [selected, setSelected] = useState(null)
  const [caption, setCaption] = useState('')
  const [posting, setPosting] = useState(false)
  const [error, setError] = useState('')
  const [done, setDone] = useState(false)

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

  function pick(show) {
    setSelected(show)
    setCaption(show.name || '')
    setError('')
  }

  async function handlePost() {
    if (!selected) return
    setPosting(true)
    setError('')
    try {
      await api.post('/tiktok/publish', { slideshowId: selected.id, caption })
      setDone(true)
    } catch (e) {
      setError(e.message || 'Failed to post to TikTok')
    } finally {
      setPosting(false)
    }
  }

  return (
    <div className="modal" onMouseDown={onClose}>
      <div className="modal__card tiktok-post" onMouseDown={(e) => e.stopPropagation()}>
        {status === null && <p className="tiktok-post__msg">Checking TikTok connection…</p>}

        {status && !status.connected && (
          <>
            <h2 className="modal__title">Connect TikTok to post</h2>
            <p className="tiktok-post__msg">
              Connect your TikTok account to upload slideshows straight to your drafts.
            </p>
            <div className="modal__actions">
              <button type="button" className="btn btn--ghost btn--sm" onClick={onClose}>Cancel</button>
              <a className="btn btn--primary btn--sm" href="/api/tiktok/connect">Connect TikTok</a>
            </div>
          </>
        )}

        {status?.connected && done && (
          <>
            <h2 className="modal__title">Sent to your TikTok drafts</h2>
            <p className="tiktok-post__msg">
              Open the TikTok app to review and finish posting your slideshow.
            </p>
            <div className="modal__actions">
              <button type="button" className="btn btn--primary btn--sm" onClick={onClose}>Done</button>
            </div>
          </>
        )}

        {status?.connected && !done && (
          <>
            <h2 className="modal__title">Post a slideshow to TikTok</h2>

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
                    className={`tiktok-post__item${selected?.id === s.id ? ' is-selected' : ''}`}
                    onClick={() => pick(s)}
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

            {selected && (
              <label className="tiktok-post__caption">
                <span>Caption</span>
                <textarea
                  rows={3}
                  value={caption}
                  onChange={(e) => setCaption(e.target.value)}
                  placeholder="Write a caption…"
                />
              </label>
            )}

            {error && <p className="tiktok-post__error">{error}</p>}

            <div className="modal__actions">
              <button type="button" className="btn btn--ghost btn--sm" onClick={onClose} disabled={posting}>Cancel</button>
              <button
                type="button"
                className="btn btn--primary btn--sm"
                onClick={handlePost}
                disabled={!selected || posting}
              >
                {posting ? 'Posting…' : 'Post to TikTok'}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  )
}
