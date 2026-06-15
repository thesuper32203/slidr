import { Link } from 'react-router-dom'

export default function CTAStrip() {
  return (
    <section className="section section--tight">
      <div className="wrap">
        <div className="cta reveal">
          <h2>Start shipping every day</h2>
          <p>Join creators who've stopped struggling with content and started posting on autopilot.</p>
          <div className="cta__btns">
            <Link className="btn btn--primary" to="/onboarding">Start free</Link>
            <a className="btn btn--ghost" href="#how">See how it works</a>
          </div>
        </div>
      </div>
    </section>
  )
}
