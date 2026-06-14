import { betterAuth } from 'better-auth'
import { pool } from './db.js'

// During the migration this instance only validates sessions (the "checker").
// Cookie validation depends on BETTER_AUTH_SECRET + the shared database, both
// of which match the issuer still running on Vercel, so cookies it minted here
// resolve correctly. Google/MCP issuer config gets added when auth fully moves.
export const auth = betterAuth({
  database: pool,
  baseURL: process.env.BETTER_AUTH_URL,
  trustedOrigins: [
    process.env.BETTER_AUTH_URL,
    ...(process.env.BETTER_AUTH_TRUSTED_ORIGINS || '').split(','),
    'http://localhost:4000',
  ].flatMap((o) => {
    const t = o?.trim()
    return t ? [t] : []
  }),
})

export async function getSessionUser(req) {
  const headers = new Headers()
  for (const [k, v] of Object.entries(req.headers)) {
    if (v != null) headers.set(k, Array.isArray(v) ? v.join(', ') : v)
  }
  const session = await auth.api.getSession({ headers })
  return session?.user ?? null
}
