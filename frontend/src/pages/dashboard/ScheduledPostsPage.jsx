import { useEffect, useState } from 'react'
import { api } from '../../lib/api'
import CreateScheduleModal from '../../components/dashboard/CreateScheduleModal'

const STATUS_LABEL = {
  pending: 'Scheduled',
  posting: 'Posting…',
  posted: 'Posted',
  failed: 'Failed',
}

function formatWhen(iso) {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ''
  return d.toLocaleString(undefined, {
    weekday: 'short', month: 'short', day: 'numeric',
    hour: 'numeric', minute: '2-digit',
  })
}

export default function ScheduledPostsPage() {
  const [posts, setPosts] = useState(null)
  const [error, setError] = useState('')
  const [showModal, setShowModal] = useState(false)

  function load() {
    api.get('/scheduled-posts')
      .then((d) => setPosts(d.posts || []))
      .catch((e) => setError(e.message))
  }

  useEffect(() => { load() }, [])

  async function cancel(id) {
    try {
      await api.del(`/scheduled-posts/${id}`)
      setPosts((prev) => (prev ? prev.filter((p) => p.id !== id) : prev))
    } catch (e) {
      setError(e.message)
    }
  }

  return (
    <div className="dash-page">
      <header className="dash-head dash-head--row">
        <div>
          <h1>Scheduled Posts</h1>
          <p className="dash-head__sub">Queue slideshows to auto-post to TikTok at the date and time you choose.</p>
        </div>
        <button className="btn btn--primary btn--sm" onClick={() => setShowModal(true)}>
          Create schedule
        </button>
      </header>

      {error && <p className="auth-error">{error}</p>}
      {posts === null && !error && <p className="dash-card__note">Loading…</p>}
      {posts && posts.length === 0 && (
        <p className="dash-card__note">No scheduled posts yet. Create a schedule to get started.</p>
      )}

      {posts && posts.length > 0 && (
        <div className="schedule-list">
          {posts.map((p) => (
            <div key={p.id} className={`schedule-row schedule-row--${p.status}`}>
              <div className="schedule-row__thumb">
                {p.thumbnail
                  ? <img src={p.thumbnail} alt={p.slideshow_name || 'Slideshow'} loading="lazy" />
                  : <div className="schedule-row__placeholder" />}
              </div>
              <div className="schedule-row__main">
                <span className="schedule-row__name">{p.slideshow_name || 'Deleted slideshow'}</span>
                <span className="schedule-row__when">
                  {formatWhen(p.scheduled_at)} · {p.privacy === 'public' ? 'Public' : 'Draft'}
                </span>
                {p.caption && <span className="schedule-row__caption">{p.caption}</span>}
                {p.status === 'failed' && p.error && (
                  <span className="schedule-row__err">{p.error}</span>
                )}
              </div>
              <span className={`schedule-badge schedule-badge--${p.status}`}>
                {STATUS_LABEL[p.status] || p.status}
              </span>
              {(p.status === 'pending' || p.status === 'failed') && (
                <button className="btn btn--ghost btn--sm" onClick={() => cancel(p.id)}>
                  Cancel
                </button>
              )}
            </div>
          ))}
        </div>
      )}

      {showModal && (
        <CreateScheduleModal
          onClose={() => setShowModal(false)}
          onScheduled={load}
        />
      )}
    </div>
  )
}
