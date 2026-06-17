import { Link } from 'react-router-dom'

const SERVER_URL = 'https://slidr.cloud/api/mcp'

const CLIENTS = [
  'Claude Desktop', 'Claude Code', 'ChatGPT', 'Cursor',
  'OpenAI Codex', 'Windsurf', 'Cline', 'Hermes Agent',
]

const STEPS = [
  {
    title: 'Open your client’s connector settings',
    body: 'In Claude Desktop: Settings → Connectors → Add custom connector. Cursor, Claude Code, and others expose the same idea under their MCP or tools panel.',
  },
  {
    title: 'Paste the Slidr MCP server URL',
    body: 'Point the connector at the Slidr server URL below.',
    url: true,
  },
  {
    title: 'Sign in with your Slidr account',
    body: 'Click Connect and the client opens your browser to sign in — the same login you use here. Approve it and your agent acts as you, scoped to your account.',
  },
]

const TOOL_GROUPS = [
  {
    title: 'Getting started',
    tools: [
      ['verify_connection', 'Check your agent is connected and authenticated to your Slidr account.'],
      ['welcome', 'Open a Slidr session. Returns whether you are new or returning.'],
    ],
  },
  {
    title: 'Albums',
    tools: [
      ['list_albums', 'List the image albums in your account.'],
      ['create_album', 'Make a new named album to group images.'],
      ['get_album_pictures', 'See the images saved inside an album.'],
      ['add_album_images', 'Add images to an album by URL.'],
    ],
  },
  {
    title: 'Images',
    tools: [
      ['search_images', 'Pull matching images from Pinterest for any topic.'],
    ],
  },
  {
    title: 'Slideshows',
    tools: [
      ['create_script', 'Save a named script with one caption per page.'],
      ['create_slideshow', 'Render captions onto album images and save as a slideshow.'],
    ],
  },
]

export default function McpPage() {
  return (
    <div className="dash-page">
      <header className="dash-head">
        <div>
          <p className="dash-eyebrow">MCP</p>
          <h1>Connect to the Slidr MCP server</h1>
          <p>
            Hand your TikTok slideshow studio to any agent. Connect Claude, ChatGPT,
            Cursor, or any MCP client and ask it to source images, build albums, and
            render captioned slides.
          </p>
        </div>
      </header>

      <section className="dash-card">
        <div className="dash-card__head">
          <h2>Server URL</h2>
          <p className="dash-card__sub">Any client that speaks MCP over Streamable HTTP can add Slidr as a custom connector.</p>
        </div>
        <div className="mcp-url">
          <code>{SERVER_URL}</code>
        </div>
      </section>

      <section className="dash-card">
        <div className="dash-card__head">
          <h2>Connect in three steps</h2>
        </div>
        <ol className="mcp-steps">
          {STEPS.map((s, i) => (
            <li className="mcp-step" key={s.title}>
              <div className="mcp-step__num">{i + 1}</div>
              <div className="mcp-step__body">
                <h3>{s.title}</h3>
                <p>{s.body}</p>
                {s.url && (
                  <div className="mcp-url">
                    <code>{SERVER_URL}</code>
                  </div>
                )}
              </div>
            </li>
          ))}
        </ol>
        <p className="dash-card__sub">
          Prefer a token? Use an API key from your{' '}
          <Link to="/dashboard/developer">Developer settings</Link> as a{' '}
          <code>Authorization: Bearer sk_…</code> header instead.
        </p>
      </section>

      <section className="dash-card">
        <div className="dash-card__head">
          <h2>Works with the clients you already use</h2>
        </div>
        <div className="mcp-clients">
          {CLIENTS.map((c) => (
            <div className="mcp-client" key={c}>{c}</div>
          ))}
        </div>
      </section>

      <section className="dash-card">
        <div className="dash-card__head">
          <h2>What your agent can do</h2>
          <p className="dash-card__sub">Every tool maps to a real Slidr endpoint, so an agent can run the same flows you would here.</p>
        </div>
        <div className="mcp-tools">
          {TOOL_GROUPS.map((g) => (
            <div className="mcp-tool-group" key={g.title}>
              <h4>{g.title}</h4>
              <ul>
                {g.tools.map(([name, desc]) => (
                  <li key={name}>
                    <code>{name}</code>
                    <span>{desc}</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>
    </div>
  )
}
