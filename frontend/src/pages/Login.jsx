import { useState } from 'react'
import { Link, Navigate } from 'react-router-dom'
import { authClient, useSession } from '../lib/auth-client'

export default function Login() {
  const { data: session, isPending } = useSession()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const isLocal = typeof window !== 'undefined' &&
    /^(localhost|127\.0\.0\.1|\[::1\])/.test(window.location.hostname)

  // When an MCP client (e.g. Claude) starts the OAuth flow with no session,
  // better-auth redirects here as /login?<original authorize params>. After
  // sign-in we must send the user BACK to the authorize endpoint to resume the
  // flow and issue the code — otherwise they just land on the dashboard and the
  // connector never completes. Plain logins (no OAuth params) go to /dashboard.
  const oauthResume = (() => {
    if (typeof window === 'undefined') return null
    const qs = window.location.search
    const params = new URLSearchParams(qs)
    if (params.get('client_id') && params.get('response_type')) {
      return `/api/auth/mcp/authorize${qs}`
    }
    return null
  })()
  const postLogin = oauthResume || '/dashboard'

  if (isPending) return <div className="auth-loading">Loading…</div>
  if (session?.user) {
    if (oauthResume) {
      window.location.href = oauthResume
      return <div className="auth-loading">Connecting…</div>
    }
    return <Navigate to="/dashboard" replace />
  }

  async function handleGoogle() {
    setError('')
    setLoading(true)
    const { error: err } = await authClient.signIn.social({
      provider: 'google',
      callbackURL: postLogin
    })
    if (err) {
      setError(err.message || 'Sign in failed')
      setLoading(false)
    }
  }

  // Local-only shortcut: sign in as the shared dev user via Better Auth's email
  // endpoints (enabled only in dev). Avoids Google and the api/dev-login helper,
  // which is excluded from the Vercel build by .vercelignore. Seeds the user on
  // first run, then navigates the same way a real login would.
  async function handleDevLogin() {
    setError('')
    setLoading(true)
    const creds = { email: 'dev@slidr.local', password: 'devpassword123!' }
    let { error: err } = await authClient.signIn.email(creds)
    if (err) {
      await authClient.signUp.email({ ...creds, name: 'Dev Tester' })
      ;({ error: err } = await authClient.signIn.email(creds))
    }
    if (err) {
      setError(err.message || 'Dev login failed')
      setLoading(false)
      return
    }
    window.location.href = postLogin
  }

  return (
    <div className="auth-page">
      <div className="auth-card">
        <Link className="logo auth-logo" to="/">Slid<b>r</b></Link>
        <h1 className="auth-title">Welcome back</h1>
        <p style={{ color: 'var(--muted)', marginBottom: '2rem', fontSize: '15px' }}>
          Sign in to your account to continue
        </p>

        {error && <p className="auth-error" style={{ marginBottom: '1rem' }}>{error}</p>}

        <button
          className="btn btn--google"
          onClick={handleGoogle}
          disabled={loading}
        >
          {!loading && (
            <svg width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden="true">
              <path d="M17.64 9.2c0-.637-.057-1.251-.164-1.84H9v3.481h4.844c-.209 1.125-.843 2.078-1.796 2.717v2.258h2.908c1.702-1.567 2.684-3.875 2.684-6.615Z" fill="#4285F4"/>
              <path d="M9 18c2.43 0 4.467-.806 5.956-2.184l-2.908-2.258c-.806.54-1.837.86-3.048.86-2.344 0-4.328-1.584-5.036-3.711H.957v2.332A8.997 8.997 0 0 0 9 18Z" fill="#34A853"/>
              <path d="M3.964 10.707A5.41 5.41 0 0 1 3.682 9c0-.593.102-1.17.282-1.707V4.961H.957A8.996 8.996 0 0 0 0 9c0 1.452.348 2.827.957 4.039l3.007-2.332Z" fill="#FBBC05"/>
              <path d="M9 3.58c1.321 0 2.508.454 3.44 1.345l2.582-2.58C13.463.891 11.426 0 9 0A8.997 8.997 0 0 0 .957 4.961L3.964 7.293C4.672 5.163 6.656 3.58 9 3.58Z" fill="#EA4335"/>
            </svg>
          )}
          {loading ? 'Redirecting…' : 'Continue with Google'}
        </button>

        {isLocal && (
          <button
            className="btn btn--ghost"
            style={{ marginTop: '12px', width: '100%' }}
            onClick={handleDevLogin}
            disabled={loading}
          >
            Dev login (skip OAuth)
          </button>
        )}

        <p className="auth-footer" style={{ marginTop: '1.5rem' }}>
          No account? One click and you're in.
        </p>
      </div>
    </div>
  )
}
