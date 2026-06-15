const LOGOS = ['@morningroutine', 'glowlabs', '@thefitcreator', 'studio·nine', '@dailyhabit', 'Pulse']

export default function ProblemStat() {
  return (
    <section className="section section--tight stat-section">
      <div className="wrap">
        <p className="proof__label">Trusted by creators &amp; brands shipping daily</p>
        <div className="proof__row">
          {LOGOS.map((l) => <span key={l}>{l}</span>)}
        </div>
        <h2 className="stat reveal">
          <span className="stat__num">9 out of 10</span> creators quit posting because making the slides — not the ideas — is what eats the hours.
        </h2>
      </div>
    </section>
  )
}
