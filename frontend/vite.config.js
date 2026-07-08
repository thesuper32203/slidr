import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// `vercel dev` serves the /api routes locally and sets VERCEL=1. In that mode
// we must NOT proxy /api to production, or local logins would be handled by the
// prod auth handler and redirect to the prod domain. Standalone `vite`
// (npm run dev) keeps proxying so the frontend can use the deployed API.
const underVercelDev = !!process.env.VERCEL

// Auth/issuer + Vercel-only routes (/api/auth, /api/mcp, /api/oauth-*, …) go to
// VITE_API_TARGET; default is prod. For full local dev this points at the local
// `vercel dev` (http://localhost:3001). A local http target keeps the original
// Host so Better Auth builds localhost URLs / validates the session cookie.
const apiTarget = process.env.VITE_API_TARGET || 'https://slidr-zeta.vercel.app'
const apiIsLocal = apiTarget.startsWith('http://')

// VITE_BACKEND_TARGET (http://localhost:8080) routes the Express data APIs to a
// locally running backend instead of prod. The local backend shares the same
// .env.local (Supabase + BETTER_AUTH_SECRET), so it reads real prod data and
// accepts the locally minted session. Left unset, data flows through apiTarget.
const backendTarget = process.env.VITE_BACKEND_TARGET
const DATA_ROUTES = [
  '/api/scripts', '/api/albums', '/api/images', '/api/slideshows',
  '/api/tiktok-media', '/api/tiktok', '/api/analytics', '/api/scheduled-posts', '/api/automations', '/api/billing',
  '/api/feedback', '/api/admin',
]

function buildProxy() {
  if (underVercelDev) return undefined
  const proxy = {}
  if (backendTarget) {
    for (const route of DATA_ROUTES) {
      proxy[route] = { target: backendTarget, changeOrigin: false, secure: false }
    }
  }
  // Catch-all for everything else under /api (auth, mcp, oauth).
  proxy['/api'] = { target: apiTarget, changeOrigin: !apiIsLocal, secure: !apiIsLocal }
  // OAuth discovery for MCP clients. Prod serves these via vercel.json rewrites;
  // locally they must reach `vercel dev` too, otherwise the SPA fallback returns
  // index.html and connector setup fails. Keeping the host (changeOrigin:false)
  // makes the metadata advertise the same localhost:4000 the client connects to.
  proxy['/.well-known/oauth-authorization-server'] = { target: apiTarget, changeOrigin: !apiIsLocal, secure: !apiIsLocal }
  proxy['/.well-known/oauth-protected-resource'] = { target: apiTarget, changeOrigin: !apiIsLocal, secure: !apiIsLocal }
  return proxy
}

// Prerender (vite-react-ssg) only the public marketing routes. Auth/dashboard
// routes stay client-only SPA: they're auth-gated and must not be indexed.
// Discovered child paths arrive relative (e.g. "privacy", not "/privacy").
const PRERENDER = new Set([
  '/', 'privacy', 'terms', 'mcp',
  'how-to-make-a-tiktok-slideshow',
  'tiktok-photo-slideshow-ideas',
  'how-to-schedule-tiktok-posts',
  'tiktok-slideshow-vs-video',
  'blog',
  'blog/how-many-photos-tiktok-slideshow',
  'blog/tiktok-slideshow-not-getting-views',
  'blog/how-to-add-music-to-tiktok-slideshow',
])

export default defineConfig({
  plugins: [react()],
  ssgOptions: {
    includedRoutes(paths) {
      return paths.filter((p) => PRERENDER.has(p))
    },
  },
  server: {
    port: 4000,
    proxy: buildProxy(),
  },
})
