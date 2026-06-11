import { Link, useNavigate } from 'react-router-dom'
import { useSession, signOut } from '../lib/auth-client'

export default function Navbar() {
  const { data: session, isPending } = useSession()
  const navigate = useNavigate()

  async function handleSignOut() {
    await signOut()
    navigate('/')
  }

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
          {!isPending && (
            session?.user ? (
              <>
                <Link className="nav__signin" to="/dashboard">{session.user.email}</Link>
                <button className="btn btn--primary btn--sm" onClick={handleSignOut}>Sign out</button>
              </>
            ) : (
              <>
                <Link className="nav__signin" to="/login">Sign in</Link>
                <Link className="btn btn--primary btn--sm" to="/onboarding">Get started</Link>
              </>
            )
          )}
        </div>
      </div>
    </header>
  )
}
