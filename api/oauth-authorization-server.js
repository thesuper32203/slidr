import { oAuthDiscoveryMetadata } from 'better-auth/plugins'
import { auth } from './_lib/auth.js'

const metadata = oAuthDiscoveryMetadata(auth)

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*')
  res.setHeader('Access-Control-Allow-Methods', '*')
  res.setHeader('Access-Control-Allow-Headers', '*')
  if (req.method === 'OPTIONS') {
    res.statusCode = 204
    res.end()
    return
  }

  const headers = {}
  for (const [k, v] of Object.entries(req.headers)) {
    if (v != null) headers[k] = Array.isArray(v) ? v.join(', ') : v
  }
  const webReq = new Request(
    new URL(req.url, `https://${req.headers.host}`),
    { method: req.method, headers }
  )
  const webRes = await metadata(webReq)

  res.statusCode = webRes.status
  for (const [k, v] of webRes.headers.entries()) res.setHeader(k, v)
  res.setHeader('Access-Control-Allow-Origin', '*')
  res.end(Buffer.from(await webRes.arrayBuffer()))
}
