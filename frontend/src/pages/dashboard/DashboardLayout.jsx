import { useEffect, useState } from 'react'
import { Outlet } from 'react-router-dom'
import Sidebar from '../../components/dashboard/Sidebar'
import PostToTikTokModal from '../../components/dashboard/PostToTikTokModal'
import { prefetchAlbums } from './CollectionsPage'
import { prefetchScripts } from './ScriptsPage'
import { prefetchSlideshows } from './SlideshowsPage'
import { prefetchBilling } from './SettingsPage'

export default function DashboardLayout() {
  const [postOpen, setPostOpen] = useState(false)

  useEffect(() => {
    prefetchAlbums()
    prefetchScripts()
    prefetchSlideshows()
    prefetchBilling()
  }, [])

  return (
    <div className="dash">
      <Sidebar />
      <main className="dash__main">
        <Outlet />
      </main>
      <button
        type="button"
        className="fab"
        aria-label="Post a slideshow to TikTok"
        onClick={() => setPostOpen(true)}
      >
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round">
          <path d="M12 5v14M5 12h14" />
        </svg>
      </button>
      {postOpen && <PostToTikTokModal onClose={() => setPostOpen(false)} />}
    </div>
  )
}
