import ApiKeyTable from '../../components/dashboard/ApiKeyTable'

const ENDPOINTS = [
  { method: 'POST', path: '/api/v1/collections', desc: 'Create a collection.' },
  { method: 'POST', path: '/api/v1/collections/:id/albums', desc: 'Create an album in a collection.' },
  { method: 'POST', path: '/api/v1/albums/:id/search', desc: 'Run a Pinterest search and ingest results.' },
  { method: 'POST', path: '/api/v1/slideshows', desc: 'Build a slideshow from a prompt.' },
  { method: 'GET', path: '/api/v1/slideshows/:id', desc: 'Get build status and slide URLs.' },
  { method: 'POST', path: '/api/v1/slideshows/:id/publish', desc: 'Publish a slideshow to TikTok.' },
  { method: 'GET', path: '/api/v1/autopilots', desc: 'List automated posting configs.' },
]

export default function DeveloperPage() {
  return (
    <div className="dash-page">
      <header className="dash-head">
        <div>
          <h1>Developer</h1>
          <p>The slidr API your MCP server calls. Authenticate with a key using <code>Authorization: Bearer sk_…</code></p>
        </div>
      </header>

      <section className="dash-card">
        <div className="dash-card__head">
          <h2>API keys</h2>
          <button className="btn btn--primary btn--sm" disabled>Create key</button>
        </div>
        <ApiKeyTable />
      </section>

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
