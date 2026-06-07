import { auth } from './_lib/auth.js'
import { pool } from './_lib/db.js'
import { readJson } from './_lib/http.js'

const RESOURCE_METADATA = 'https://slidr-zeta.vercel.app/.well-known/oauth-protected-resource'

const TOOLS = [
  {
    name: 'verify_connection',
    description: 'Verify your slidr connection. Returns the authenticated slidr account.',
    inputSchema: { type: 'object', properties: {} },
  },
]

function json(res, status, obj) {
  res.statusCode = status
  res.setHeader('Content-Type', 'application/json')
  res.end(JSON.stringify(obj))
}
const ok = (id, result) => ({ jsonrpc: '2.0', id, result })
const err = (id, code, message) => ({ jsonrpc: '2.0', id: id ?? null, error: { code, message } })

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*')
  res.setHeader('Access-Control-Allow-Methods', '*')
  res.setHeader('Access-Control-Allow-Headers', '*')
  res.setHeader('Access-Control-Expose-Headers', 'WWW-Authenticate, Mcp-Session-Id')
  if (req.method === 'OPTIONS') { res.statusCode = 204; res.end(); return }

  // Validate the OAuth access token against the DB (Better Auth).
  const headers = new Headers()
  for (const [k, v] of Object.entries(req.headers)) {
    if (v != null) headers.set(k, Array.isArray(v) ? v.join(', ') : v)
  }
  let session = null
  try {
    session = await auth.api.getMcpSession({ headers })
  } catch {
    session = null
  }
  if (!session) {
    res.setHeader('WWW-Authenticate', `Bearer resource_metadata="${RESOURCE_METADATA}"`)
    json(res, 401, err(null, -32001, 'Unauthorized'))
    return
  }

  if (req.method !== 'POST') {
    json(res, 405, err(null, -32600, 'Method not allowed'))
    return
  }

  let msg
  try { msg = await readJson(req) } catch { json(res, 400, err(null, -32700, 'Parse error')); return }

  const { id, method, params } = msg || {}

  if (method === 'initialize') {
    json(res, 200, ok(id, {
      protocolVersion: params?.protocolVersion || '2025-06-18',
      capabilities: { tools: {} },
      serverInfo: { name: 'slidr', version: '1.0.0' },
    }))
    return
  }

  if (method === 'notifications/initialized' || method?.startsWith('notifications/')) {
    res.statusCode = 202
    res.end()
    return
  }

  if (method === 'tools/list') {
    json(res, 200, ok(id, { tools: TOOLS }))
    return
  }

  if (method === 'tools/call') {
    const name = params?.name
    if (name === 'verify_connection') {
      const { rows } = await pool.query('select id, email, name from public."user" where id = $1', [session.userId])
      const u = rows[0] || { id: session.userId }
      return json(res, 200, ok(id, {
        content: [{ type: 'text', text: `✅ Connected to slidr as ${u.email || u.name || u.id}` }],
      }))
    }
    return json(res, 200, ok(id, { isError: true, content: [{ type: 'text', text: `Unknown tool: ${name}` }] }))
  }

  json(res, 200, err(id, -32601, `Method not found: ${method}`))
}
