import { betterAuth } from 'better-auth'
import { mcp } from 'better-auth/plugins'
import { pool } from './db.js'

export const devLoginEnabled =
  (process.env.VERCEL_ENV === 'development' || !process.env.VERCEL_ENV) &&
  process.env.DISABLE_DEV_LOGIN !== '1'

export const auth = betterAuth({
  database: pool,
  emailAndPassword: { enabled: devLoginEnabled },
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
  ].flatMap(o => {
    const t = o?.trim()
    return t ? [t] : []
  }),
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
