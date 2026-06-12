import { auth, devLoginEnabled } from './_lib/auth.js'

const DEV_EMAIL = 'dev@slidr.local'
const DEV_PASSWORD = 'devpassword123!'
const DEV_NAME = 'Dev Tester'

function isLocalHost(req) {
  const host = (req.headers.host || '').toLowerCase()
  return host.startsWith('localhost') || host.startsWith('127.0.0.1') || host.startsWith('[::1]')
}

export default async function handler(req, res) {
  if (!devLoginEnabled || !isLocalHost(req)) {
    res.status(404).json({ error: 'Not found' })
    return
  }

  try {
    try {
      await auth.api.signUpEmail({ body: { email: DEV_EMAIL, password: DEV_PASSWORD, name: DEV_NAME } })
    } catch {
      // Account already seeded — fall through to sign-in.
    }

    const response = await auth.api.signInEmail({
      body: { email: DEV_EMAIL, password: DEV_PASSWORD },
      asResponse: true,
    })

    const cookies = typeof response.headers.getSetCookie === 'function'
      ? response.headers.getSetCookie()
      : [response.headers.get('set-cookie')].filter(Boolean)
    if (cookies.length) res.setHeader('Set-Cookie', cookies)

    // Honor ?next= for resuming an MCP OAuth flow, but only same-origin relative
    // paths (must start with a single "/") to avoid an open redirect.
    const nextParam = new URL(req.url, `http://${req.headers.host}`).searchParams.get('next')
    const dest = nextParam && /^\/(?!\/)/.test(nextParam) ? nextParam : '/dashboard'

    res.writeHead(302, { Location: dest })
    res.end()
  } catch (e) {
    res.status(500).json({ error: e?.message || 'Dev login failed' })
  }
}
