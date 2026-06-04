import { betterAuth } from 'better-auth'
import { Pool } from 'pg'

const auth = betterAuth({
  database: new Pool({
    connectionString: process.env.DATABASE_URL,
    ssl: { rejectUnauthorized: false }
  }),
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
  ].map(o => o?.trim()).filter(Boolean)
})

function bufferBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = []
    req.on('data', c => chunks.push(c))
    req.on('end', () => resolve(Buffer.concat(chunks)))
    req.on('error', reject)
  })
}

export default async function handler(req, res) {
  const hasBody = !['GET', 'HEAD'].includes(req.method)
  const body = hasBody ? await bufferBody(req) : undefined

  const headers = {}
  for (const [k, v] of Object.entries(req.headers)) {
    if (v != null) headers[k] = Array.isArray(v) ? v.join(', ') : v
  }

  const webReq = new Request(
    new URL(req.url, `https://${req.headers.host}`),
    { method: req.method, headers, body: body?.length ? body : undefined }
  )

  const webRes = await auth.handler(webReq)

  res.statusCode = webRes.status
  for (const [k, v] of webRes.headers.entries()) res.setHeader(k, v)
  res.end(Buffer.from(await webRes.arrayBuffer()))
}
