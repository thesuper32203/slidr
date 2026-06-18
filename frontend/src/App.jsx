import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import Home from './pages/Home'
import Privacy from './pages/Privacy'
import Terms from './pages/Terms'
import McpSetup from './pages/McpSetup'
import Login from './pages/Login'
import Signup from './pages/Signup'
import Onboarding from './pages/Onboarding'
import DashboardLayout from './pages/dashboard/DashboardLayout'
import CollectionsPage from './pages/dashboard/CollectionsPage'
import AlbumDetailPage from './pages/dashboard/AlbumDetailPage'
import ScriptsPage from './pages/dashboard/ScriptsPage'
import ScriptCollectionDetailPage from './pages/dashboard/ScriptCollectionDetailPage'
import SlideshowsPage from './pages/dashboard/SlideshowsPage'
import CreateSlideshowPage from './pages/dashboard/CreateSlideshowPage'
import SlideshowDetailPage from './pages/dashboard/SlideshowDetailPage'
import ScheduledPostsPage from './pages/dashboard/ScheduledPostsPage'
import SettingsPage from './pages/dashboard/SettingsPage'
import DeveloperPage from './pages/dashboard/DeveloperPage'
import McpPage from './pages/dashboard/McpPage'
import DashboardPage from './pages/dashboard/DashboardPage'
import ProtectedRoute from './components/ProtectedRoute'
import FeedbackButton from './components/FeedbackButton'
import AdminPage from './pages/admin/AdminPage'

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/privacy" element={<Privacy />} />
        <Route path="/terms" element={<Terms />} />
        <Route path="/mcp" element={<McpSetup />} />
        <Route path="/login" element={<Login />} />
        <Route path="/signup" element={<Signup />} />
        <Route path="/onboarding" element={<Onboarding />} />
        <Route path="/admin" element={<AdminPage />} />
        <Route path="/dashboard" element={
          <ProtectedRoute><DashboardLayout /></ProtectedRoute>
        }>
          <Route index element={<DashboardPage />} />
          <Route path="collections" element={<CollectionsPage />} />
          <Route path="collections/:albumId" element={<AlbumDetailPage />} />
          <Route path="scripts" element={<ScriptsPage />} />
          <Route path="scripts/:collectionId" element={<ScriptCollectionDetailPage />} />
          <Route path="slideshows" element={<SlideshowsPage />} />
          <Route path="slideshows/create" element={<CreateSlideshowPage />} />
          <Route path="slideshows/:slideshowId" element={<SlideshowDetailPage />} />
          <Route path="scheduled" element={<ScheduledPostsPage />} />
          <Route path="settings" element={<SettingsPage />} />
          <Route path="developer" element={<DeveloperPage />} />
          <Route path="mcp" element={<McpPage />} />
        </Route>
      </Routes>
      <FeedbackButton />
    </BrowserRouter>
  )
}
