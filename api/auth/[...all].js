import { auth } from '../_lib/auth.js'

function bufferBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = []
    req.on('data', c => chunks.push(c))
    req.on('end', () => resolve(Buffer.concat(chunks)))
    req.on('error', reject)
  })
}

export default async function handler(req, res) {
  // CORS preflight for OAuth/MCP clients (e.g. Claude connectors) that fetch
  // /api/auth/* cross-origin. Better Auth doesn't answer OPTIONS, so we do.
  if (req.method === 'OPTIONS') {
    res.setHeader('Access-Control-Allow-Origin', '*')
    res.setHeader('Access-Control-Allow-Methods', '*')
    res.setHeader('Access-Control-Allow-Headers', '*')
    res.setHeader('Access-Control-Max-Age', '86400')
    res.statusCode = 204
    res.end()
    return
  }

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
  if (!res.getHeader('Access-Control-Allow-Origin')) {
    res.setHeader('Access-Control-Allow-Origin', '*')
  }
  res.setHeader('Access-Control-Expose-Headers', 'WWW-Authenticate')
  res.end(Buffer.from(await webRes.arrayBuffer()))
}
