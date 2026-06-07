export default function PlanBadge({ plan = 'free', status = 'active', renewsAt }) {
  const label = plan.charAt(0).toUpperCase() + plan.slice(1)
  return (
    <div className="plan-badge">
      <div className="plan-badge__row">
        <span className={`plan-badge__name plan-badge__name--${plan}`}>{label}</span>
        <span className="plan-badge__status">{status}</span>
      </div>
      {renewsAt && <p className="plan-badge__meta">Renews {renewsAt}</p>}
    </div>
  )
}
