import { Link } from 'react-router-dom'

export default function Navbar() {
  return (
    <header className="nav">
      <div className="wrap nav__inner">
        <Link className="logo" to="/" aria-label="Slidr home">
          <span>Slid<b>r</b></span>
        </Link>
        <nav className="nav__links">
          <a href="/#how">How it works</a>
          <a href="/#features">Features</a>
          <a href="/#pricing">Pricing</a>
          <a href="/#faq">FAQ</a>
        </nav>
        <div className="nav__right">
          <Link className="nav__signin" to="/login">Sign in</Link>
          <Link className="btn btn--primary btn--sm" to="/onboarding">Get started</Link>
        </div>
      </div>
    </header>
  )
}
