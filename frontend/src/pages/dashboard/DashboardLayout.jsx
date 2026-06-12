import { useEffect } from 'react'
import { Outlet } from 'react-router-dom'
import Sidebar from '../../components/dashboard/Sidebar'
import { prefetchAlbums } from './CollectionsPage'
import { prefetchScripts } from './ScriptsPage'
import { prefetchSlideshows } from './SlideshowsPage'

export default function DashboardLayout() {
  useEffect(() => {
    prefetchAlbums()
    prefetchScripts()
    prefetchSlideshows()
  }, [])

  return (
    <div className="dash">
      <Sidebar />
      <main className="dash__main">
        <Outlet />
      </main>
    </div>
  )
}
