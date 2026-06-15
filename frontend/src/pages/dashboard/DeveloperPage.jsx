const ENDPOINTS = [
  { method: 'GET', path: '/api/v1/me', desc: 'Verify your API key; returns your account.' },
  { method: 'GET', path: '/api/v1/albums', desc: 'List your albums.' },
  { method: 'POST', path: '/api/v1/albums', desc: 'Create an album (body: name, search_query).' },
]

export default function DeveloperPage() {
  return (
    <div className="dash-page">
      <header className="dash-head">
        <div>
          <p className="dash-eyebrow">API</p>
          <h1>Developer</h1>
          <p>The slidr API your MCP server calls. Authenticate with a key using <code>Authorization: Bearer sk_…</code></p>
        </div>
      </header>

      <section className="dash-card">
        <div className="dash-card__head">
          <h2>Endpoints</h2>
        </div>
        <ul className="endpoint-list">
          {ENDPOINTS.map((e) => (
            <li key={e.method + e.path} className="endpoint">
              <span className={`endpoint__method endpoint__method--${e.method.toLowerCase()}`}>{e.method}</span>
              <code className="endpoint__path">{e.path}</code>
              <span className="endpoint__desc">{e.desc}</span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}
