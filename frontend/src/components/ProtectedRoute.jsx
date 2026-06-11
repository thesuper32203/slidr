import { Navigate } from 'react-router-dom'
import { useSession } from '../lib/auth-client'

export default function ProtectedRoute({ children }) {
  const { data: session, isPending } = useSession()

  if (isPending) return <div className="auth-loading">Loading…</div>
  if (!session?.user) return <Navigate to="/login" replace />
  return children
}
