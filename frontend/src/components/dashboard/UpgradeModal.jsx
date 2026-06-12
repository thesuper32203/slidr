import { Link } from 'react-router-dom'

export default function UpgradeModal({ message, onClose }) {
  return (
    <div className="modal" onMouseDown={onClose}>
      <div className="modal__card upgrade-modal" onMouseDown={(e) => e.stopPropagation()}>
        <div className="upgrade-modal__mark">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
            <path d="M12 3l2.5 5 5.5.8-4 3.9.9 5.5L12 21l-4.9 2.6.9-5.5-4-3.9 5.5-.8z" />
          </svg>
        </div>
        <h2 className="modal__title">You've hit your free limit</h2>
        <p className="dash-card__note" style={{ marginBottom: '22px' }}>
          {message || 'Upgrade your account to get more space.'}
        </p>
        <div className="modal__actions">
          <button type="button" className="btn btn--ghost btn--sm" onClick={onClose}>
            Maybe later
          </button>
          <Link to="/#pricing" className="btn btn--primary btn--sm">
            Upgrade account
          </Link>
        </div>
      </div>
    </div>
  )
}
