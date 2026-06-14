// Curated minimal OAuth 2.0 authorization-server metadata.
//
// We deliberately do NOT proxy Better Auth's oAuthDiscoveryMetadata here: that
// advertises a full OIDC surface incl. a `jwks_uri` Better Auth doesn't actually
// serve ("Not fully implemented"). When an MCP client (e.g. Claude) sees the
// OIDC/jwks fields it tries to fetch the keys during connector setup, gets a
// 404, and aborts with "Couldn't register with the sign-in service".
//
// Better Auth's authorize/token/register endpoints work fine for the plain
// OAuth 2.0 + PKCE code flow, so we advertise only those — no jwks_uri, no
// userinfo, no id_token signing. Mirrors a known-working remote MCP connector.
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
    issuer: origin,
    authorization_endpoint: `${origin}/api/auth/mcp/authorize`,
    token_endpoint: `${origin}/api/auth/mcp/token`,
    registration_endpoint: `${origin}/api/auth/mcp/register`,
    response_types_supported: ['code'],
    grant_types_supported: ['authorization_code', 'refresh_token'],
    code_challenge_methods_supported: ['S256'],
    token_endpoint_auth_methods_supported: ['none', 'client_secret_basic', 'client_secret_post'],
    scopes_supported: ['profile', 'email', 'offline_access'],
  }))
}
