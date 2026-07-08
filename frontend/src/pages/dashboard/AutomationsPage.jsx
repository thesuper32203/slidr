import { useEffect, useState } from 'react'
import { api } from '../../lib/api'
import CreateAutomationModal from '../../components/dashboard/CreateAutomationModal'

const STATUS_LABEL = {
  active: 'Active',
  completed: 'Completed',
  cancelled: 'Cancelled',
}

const POST_STATUS_LABEL = {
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

export default function AutomationsPage() {
  const [automations, setAutomations] = useState(null)
  const [error, setError] = useState('')
  const [showModal, setShowModal] = useState(false)

  function load() {
    api.get('/automations')
      .then((d) => setAutomations(d.automations || []))
      .catch((e) => setError(e.message))
  }

  useEffect(() => { load() }, [])

  async function cancel(id) {
    try {
      await api.patch(`/automations/${id}`, { status: 'cancelled' })
      load()
    } catch (e) {
      setError(e.message)
    }
  }

  return (
    <div className="dash-page">
      <header className="dash-head dash-head--row">
        <div>
          <h1>Automation</h1>
          <p className="dash-head__sub">
            Pick an album and scripts, and a new slideshow auto-posts once a day for as many days as you choose.
          </p>
        </div>
        <button className="btn btn--primary btn--sm" onClick={() => setShowModal(true)}>
          New automation
        </button>
      </header>

      {error && <p className="auth-error">{error}</p>}
      {automations === null && !error && <p className="dash-card__note">Loading…</p>}
      {automations && automations.length === 0 && (
        <p className="dash-card__note">No automations yet. Create one to get started.</p>
      )}

      {automations && automations.length > 0 && (
        <div className="schedule-list">
          {automations.map((a) => (
            <div key={a.id} className={`schedule-row schedule-row--${a.status === 'cancelled' ? 'failed' : 'pending'}`} style={{ flexDirection: 'column', alignItems: 'stretch' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px', width: '100%' }}>
                <div className="schedule-row__thumb">
                  {a.album_thumbnail
                    ? <img src={a.album_thumbnail} alt={a.album_name} loading="lazy" />
                    : <div className="schedule-row__placeholder" />}
                </div>
                <div className="schedule-row__main">
                  <span className="schedule-row__name">{a.name || a.album_name}</span>
                  <span className="schedule-row__when">
                    {a.album_name} · {a.script_count} script{a.script_count === 1 ? '' : 's'} · {a.privacy === 'public' ? 'Public' : 'Draft'}
                  </span>
                  <span className="schedule-row__when">
                    Day {a.days_completed}/{a.total_days}
                    {a.status === 'active' && <> · next {formatWhen(a.next_run_at)}</>}
                  </span>
                </div>
                <span className={`schedule-badge schedule-badge--${a.status === 'cancelled' ? 'failed' : a.status === 'completed' ? 'posted' : 'pending'}`}>
                  {STATUS_LABEL[a.status] || a.status}
                </span>
                {a.status === 'active' && (
                  <button className="btn btn--ghost btn--sm" onClick={() => cancel(a.id)}>Cancel</button>
                )}
              </div>

              {a.posts.length > 0 && (
                <div style={{ marginTop: '10px', paddingLeft: '68px', display: 'flex', flexDirection: 'column', gap: '4px' }}>
                  {a.posts.map((p) => (
                    <span key={p.id} className="schedule-row__when">
                      {formatWhen(p.scheduled_at)} — {POST_STATUS_LABEL[p.status] || p.status}
                      {p.status === 'failed' && p.error ? ` (${p.error})` : ''}
                    </span>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {showModal && (
        <CreateAutomationModal
          onClose={() => setShowModal(false)}
          onCreated={load}
        />
      )}
    </div>
  )
}
