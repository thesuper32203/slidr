const ENDPOINTS = [
  { method: 'GET', path: '/api/v1/me', desc: 'Verify your API key; returns your account.' },
  { method: 'GET', path: '/api/v1/albums', desc: 'List your albums.' },
  { method: 'POST', path: '/api/v1/albums', desc: 'Create an album (body: name, search_query).' },
]

const MCP_TOOLS = [
  { name: 'verify_connection', params: '', desc: 'Verify credentials are working. Returns the authenticated account.' },
  { name: 'list_albums', params: '', desc: 'List all albums with picture counts and ids.' },
  { name: 'create_album', params: 'name, search_query?', desc: 'Create a new image collection.' },
  { name: 'get_album_pictures', params: 'album_id', desc: 'Get all pictures in an album with signed URLs (valid 1 hour).' },
  { name: 'search_images', params: 'query, limit?', desc: 'Search Pinterest for images matching a topic. Returns URLs. limit 1–20, default 15.' },
  { name: 'add_album_images', params: 'album_id, image_urls[]', desc: 'Download and save up to 20 image URLs into an album.' },
  { name: 'create_script', params: 'name, pages[]', desc: 'Save a named script (1–10 pages, one caption per page).' },
  { name: 'create_slideshow', params: 'album_id, captions[], name?', desc: 'Render captions onto album images and save as a slideshow. 1–20 slides.' },
  { name: 'welcome', params: '', desc: 'Open a Slidr session. Returns whether the user is new or returning.' },
  { name: 'get_tutorial', params: '', desc: 'Return the Slidr quick-start tutorial for first-time users.' },
  { name: 'set_intro_preference', params: 'skip', desc: 'Control whether the welcome intro repeats each session.' },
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
          <h2>REST Endpoints</h2>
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

      <section className="dash-card">
        <div className="dash-card__head">
          <h2>MCP Tools</h2>
          <p className="dash-card__sub">Available at <code>/api/mcp</code> via the Model Context Protocol.</p>
        </div>
        <ul className="endpoint-list">
          {MCP_TOOLS.map((t) => (
            <li key={t.name} className="endpoint">
              <span className="endpoint__method endpoint__method--mcp">MCP</span>
              <code className="endpoint__path">{t.name}{t.params ? `(${t.params})` : '()'}</code>
              <span className="endpoint__desc">{t.desc}</span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}
