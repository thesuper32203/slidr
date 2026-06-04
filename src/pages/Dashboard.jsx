import { useNavigate } from 'react-router-dom'
import { useSession, signOut } from '../lib/auth-client'

export default function Dashboard() {
  const { data: session } = useSession()
  const navigate = useNavigate()

  async function handleSignOut() {
    await signOut()
    navigate('/')
  }

  return (
    <div className="auth-page">
      <div className="auth-card">
        <h1 className="auth-title">Dashboard</h1>
        <p style={{ marginBottom: '0.5rem', color: 'var(--c-muted, #888)' }}>Signed in as</p>
        <p style={{ fontWeight: 600, marginBottom: '2rem' }}>{session?.user?.email}</p>
        <button className="btn btn--primary" onClick={handleSignOut}>
          Sign out
        </button>
      </div>
    </div>
  )
}
