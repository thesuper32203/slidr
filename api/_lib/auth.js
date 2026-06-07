import { betterAuth } from 'better-auth'
import { mcp } from 'better-auth/plugins'
import { pool } from './db.js'

export const auth = betterAuth({
  database: pool,
  socialProviders: {
    google: {
      clientId: process.env.GOOGLE_CLIENT_ID,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET
    }
  },
  trustedOrigins: [
    process.env.BETTER_AUTH_URL,
    ...(process.env.BETTER_AUTH_TRUSTED_ORIGINS || '').split(','),
    'http://localhost:4000'
  ].map(o => o?.trim()).filter(Boolean),
  plugins: [
    mcp({ loginPage: '/login' })
  ]
})

export async function getSessionUser(req) {
  const headers = new Headers()
  for (const [k, v] of Object.entries(req.headers)) {
    if (v != null) headers.set(k, Array.isArray(v) ? v.join(', ') : v)
  }
  const session = await auth.api.getSession({ headers })
  return session?.user ?? null
}
