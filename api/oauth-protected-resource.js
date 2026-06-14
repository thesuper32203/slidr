export default function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*')
  res.setHeader('Access-Control-Allow-Methods', '*')
  res.setHeader('Access-Control-Allow-Headers', '*')
  if (req.method === 'OPTIONS') { res.statusCode = 204; res.end(); return }

  const host = req.headers.host || ''
  const proto = /^(localhost|127\.0\.0\.1|\[::1\])/.test(host) ? 'http' : 'https'
  const origin = `${proto}://${host}`
  res.setHeader('Content-Type', 'application/json')
  res.statusCode = 200
  res.end(JSON.stringify({
    resource: `${origin}/api/mcp`,
    resource_name: 'slidr',
    authorization_servers: [origin],
    scopes_supported: ['profile', 'email', 'offline_access'],
    bearer_methods_supported: ['header'],
  }))
}
