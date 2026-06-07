import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// `vercel dev` serves the /api routes locally and sets VERCEL=1. In that mode
// we must NOT proxy /api to production, or local logins would be handled by the
// prod auth handler and redirect to the prod domain. Standalone `vite`
// (npm run dev) keeps proxying so the frontend can use the deployed API.
const underVercelDev = !!process.env.VERCEL

export default defineConfig({
  plugins: [react()],
  server: {
    port: 4000,
    proxy: underVercelDev ? undefined : {
      '/api': {
        target: 'https://slidr-zeta.vercel.app',
        changeOrigin: true,
        secure: true,
      },
    },
  },
})
