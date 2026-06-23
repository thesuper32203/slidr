import ProtectedRoute from '../../components/ProtectedRoute'
import DashboardLayout from './DashboardLayout'

export default function DashboardRoot() {
  return (
    <ProtectedRoute>
      <DashboardLayout />
    </ProtectedRoute>
  )
}
