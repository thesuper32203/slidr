const BASE = '/api'

async function request(path, options = {}) {
  const res = await fetch(`${BASE}${path}`, {
    credentials: 'include',
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
    ...options,
  })
  if (!res.ok) {
    let msg = res.statusText
    let code
    const body = await res.text().catch(() => '')
    if (body) {
      try {
        const parsed = JSON.parse(body)
        msg = parsed.error || body
        code = parsed.code
      } catch { msg = body }
    }
    const err = new Error(msg || `Request failed (${res.status})`)
    err.status = res.status
    err.code = code
    throw err
  }
  if (res.status === 204) return null
  return res.json()
}

export const api = {
  get: (path) => request(path),
  post: (path, body) => request(path, { method: 'POST', body: JSON.stringify(body) }),
  patch: (path, body) => request(path, { method: 'PATCH', body: JSON.stringify(body) }),
  del: (path) => request(path, { method: 'DELETE' }),
  upload: async (path, file) => {
    const res = await fetch(`${BASE}${path}`, {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': file.type },
      body: file,
    })
    if (!res.ok) {
      let msg = res.statusText
      let code
      try {
        const parsed = await res.json()
        msg = parsed.error || msg
        code = parsed.code
      } catch { /* ignore */ }
      const err = new Error(msg)
      err.status = res.status
      err.code = code
      throw err
    }
    return res.json()
  },
}
