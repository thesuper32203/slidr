import { Outlet } from 'react-router-dom'
import Sidebar from '../../components/dashboard/Sidebar'

export default function DashboardLayout() {
  return (
    <div className="dash">
      <Sidebar />
      <main className="dash__main">
        <Outlet />
      </main>
    </div>
  )
}
