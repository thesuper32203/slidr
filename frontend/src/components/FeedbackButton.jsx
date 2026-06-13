import { useState } from 'react'

export default function FeedbackButton() {
  const [open, setOpen] = useState(false)
  const [message, setMessage] = useState('')
  const [status, setStatus] = useState(null) // null | 'sending' | 'sent' | 'error'
  const [errorMsg, setErrorMsg] = useState('')

  function handleOpen() {
    setOpen(true)
    setStatus(null)
    setErrorMsg('')
  }

  function handleClose() {
    setOpen(false)
    setMessage('')
    setStatus(null)
    setErrorMsg('')
  }

  async function handleSubmit(e) {
    e.preventDefault()
    if (!message.trim()) return
    setStatus('sending')
    setErrorMsg('')
    try {
      const res = await fetch('/api/feedback', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message }),
      })
      const data = await res.json()
      if (!res.ok) {
        setErrorMsg(data.error || 'Something went wrong.')
        setStatus('error')
        return
      }
      setStatus('sent')
      setMessage('')
    } catch {
      setErrorMsg('Could not send. Check your connection.')
      setStatus('error')
    }
  }

  return (
    <>
      <button
        type="button"
        className="feedback-fab"
        onClick={handleOpen}
        aria-label="Send feedback"
        title="Send feedback"
      >
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
        </svg>
        <span>Feedback</span>
      </button>

      {open && (
        <div className="modal" onMouseDown={handleClose}>
          <div className="modal__card" onMouseDown={(e) => e.stopPropagation()}>
            {status === 'sent' ? (
              <>
                <h2 className="modal__title">Thanks!</h2>
                <p style={{ color: 'var(--muted)', marginBottom: 24 }}>
                  Your feedback has been sent. I appreciate it!
                </p>
                <div className="modal__actions">
                  <button type="button" className="btn btn--primary" onClick={handleClose}>
                    Done
                  </button>
                </div>
              </>
            ) : (
              <form onSubmit={handleSubmit}>
                <h2 className="modal__title">What can I improve or add?</h2>
                <textarea
                  className="feedback-textarea"
                  placeholder="Share your thoughts…"
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  rows={5}
                  maxLength={2000}
                  autoFocus
                  disabled={status === 'sending'}
                />
                {errorMsg && <p className="form-error" style={{ marginTop: 8 }}>{errorMsg}</p>}
                <div className="modal__actions" style={{ marginTop: 16 }}>
                  <button
                    type="button"
                    className="btn btn--ghost btn--sm"
                    onClick={handleClose}
                    disabled={status === 'sending'}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="btn btn--primary btn--sm"
                    disabled={!message.trim() || status === 'sending'}
                  >
                    {status === 'sending' ? 'Sending…' : 'Send'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </>
  )
}
