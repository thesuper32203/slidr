import { Outlet } from 'react-router-dom'
import { Analytics } from '@vercel/analytics/react'
import { SpeedInsights } from '@vercel/speed-insights/react'
import Home from './pages/Home'
import Privacy from './pages/Privacy'
import Terms from './pages/Terms'
import McpSetup from './pages/McpSetup'
import HowToMakeTikTokSlideshow from './pages/HowToMakeTikTokSlideshow'
import TikTokSlideshowIdeas from './pages/TikTokSlideshowIdeas'
import HowToScheduleTikTokPosts from './pages/HowToScheduleTikTokPosts'
import SlideshowVsVideo from './pages/SlideshowVsVideo'
import BlogIndex from './pages/blog/BlogIndex'
import HowManyPhotos from './pages/blog/HowManyPhotos'
import NotGettingViews from './pages/blog/NotGettingViews'
import AddMusic from './pages/blog/AddMusic'
import FeedbackButton from './components/FeedbackButton'

function RootLayout() {
  return (
    <>
      <Outlet />
      <FeedbackButton />
      <Analytics />
      <SpeedInsights />
    </>
  )
}

// data-router lazy: defer non-marketing (auth/dashboard) code so its
// browser-only modules are never imported during the Node prerender pass.
const lazy = (factory) => async () => ({ Component: (await factory()).default })

export const routes = [
  {
    path: '/',
    element: <RootLayout />,
    children: [
      { index: true, element: <Home /> },
      { path: 'privacy', element: <Privacy /> },
      { path: 'terms', element: <Terms /> },
      { path: 'mcp', element: <McpSetup /> },
      { path: 'how-to-make-a-tiktok-slideshow', element: <HowToMakeTikTokSlideshow /> },
      { path: 'tiktok-photo-slideshow-ideas', element: <TikTokSlideshowIdeas /> },
      { path: 'how-to-schedule-tiktok-posts', element: <HowToScheduleTikTokPosts /> },
      { path: 'tiktok-slideshow-vs-video', element: <SlideshowVsVideo /> },
      { path: 'blog', element: <BlogIndex /> },
      { path: 'blog/how-many-photos-tiktok-slideshow', element: <HowManyPhotos /> },
      { path: 'blog/tiktok-slideshow-not-getting-views', element: <NotGettingViews /> },
      { path: 'blog/how-to-add-music-to-tiktok-slideshow', element: <AddMusic /> },
      { path: 'login', lazy: lazy(() => import('./pages/Login')) },
      { path: 'signup', lazy: lazy(() => import('./pages/Signup')) },
      { path: 'onboarding', lazy: lazy(() => import('./pages/Onboarding')) },
      { path: 'admin', lazy: lazy(() => import('./pages/admin/AdminPage')) },
      {
        path: 'dashboard',
        lazy: lazy(() => import('./pages/dashboard/DashboardRoot')),
        children: [
          { index: true, lazy: lazy(() => import('./pages/dashboard/DashboardPage')) },
          { path: 'collections', lazy: lazy(() => import('./pages/dashboard/CollectionsPage')) },
          { path: 'collections/:albumId', lazy: lazy(() => import('./pages/dashboard/AlbumDetailPage')) },
          { path: 'scripts', lazy: lazy(() => import('./pages/dashboard/ScriptsPage')) },
          { path: 'scripts/:collectionId', lazy: lazy(() => import('./pages/dashboard/ScriptCollectionDetailPage')) },
          { path: 'slideshows', lazy: lazy(() => import('./pages/dashboard/SlideshowsPage')) },
          { path: 'slideshows/create', lazy: lazy(() => import('./pages/dashboard/CreateSlideshowPage')) },
          { path: 'slideshows/:slideshowId', lazy: lazy(() => import('./pages/dashboard/SlideshowDetailPage')) },
          { path: 'scheduled', lazy: lazy(() => import('./pages/dashboard/ScheduledPostsPage')) },
          { path: 'automation', lazy: lazy(() => import('./pages/dashboard/AutomationsPage')) },
          { path: 'automation/create', lazy: lazy(() => import('./pages/dashboard/CreateAutomationPage')) },
          { path: 'settings', lazy: lazy(() => import('./pages/dashboard/SettingsPage')) },
          { path: 'developer', lazy: lazy(() => import('./pages/dashboard/DeveloperPage')) },
          { path: 'mcp', lazy: lazy(() => import('./pages/dashboard/McpPage')) },
        ],
      },
    ],
  },
]
