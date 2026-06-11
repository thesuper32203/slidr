export default function EmptyState({ title, message, children }) {
  return (
    <div className="empty">
      <div className="empty__mark">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
          <rect x="3" y="3" width="18" height="18" rx="2" />
          <path d="M3 9h18M9 21V9" />
        </svg>
      </div>
      <h3>{title}</h3>
      {message && <p>{message}</p>}
      {children}
    </div>
  )
}
