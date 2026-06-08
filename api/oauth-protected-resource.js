export default function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*')
  res.setHeader('Access-Control-Allow-Methods', '*')
  res.setHeader('Access-Control-Allow-Headers', '*')
  if (req.method === 'OPTIONS') { res.statusCode = 204; res.end(); return }

  const origin = `https://${req.headers.host}`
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
