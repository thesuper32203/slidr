import { Link } from 'react-router-dom'
import Navbar from '../components/Navbar'
import Footer from '../components/Footer'
import SeoHead from '../components/SeoHead'

const SERVER_URL = 'https://slidr.cloud/api/mcp'

const CLIENTS = [
  'Claude Desktop', 'Claude Code', 'ChatGPT', 'Cursor',
  'OpenAI Codex', 'Windsurf', 'Cline', 'Hermes Agent',
]

const TOOL_GROUPS = [
  {
    title: 'Getting started',
    blurb: 'New here? Confirm the connection, then just ask in plain language.',
    tools: [
      ['verify_connection', 'Check that your agent is connected and authenticated to your Slidr account.'],
    ],
  },
  {
    title: 'Albums',
    blurb: 'Group the images you want to turn into slideshows.',
    tools: [
      ['list_albums', 'List the image albums in your account.'],
      ['create_album', 'Make a new named album to group images.'],
      ['get_album_pictures', 'See the images saved inside an album.'],
      ['add_album_images', 'Add images to an album by URL.'],
    ],
  },
  {
    title: 'Images',
    blurb: 'On-niche Pinterest sourcing is built in — nothing to connect.',
    tools: [
      ['search_images', 'Pull matching images from Pinterest for any topic.'],
    ],
  },
  {
    title: 'Slideshows',
    blurb: 'Turn an album into export-ready TikTok slides.',
    tools: [
      ['create_slideshow', 'Render your captions onto album images and save the result as a new slideshow.'],
    ],
  },
]

export default function McpSetup() {
  return (
    <>
      <SeoHead
        title="Connect Slidr to AI Agents over MCP | Slidr"
        description="Set up Slidr's MCP server so AI agents can build TikTok photo slideshows for you — create albums, write captions, and render slideshows programmatically."
        path="/mcp"
        ogType="website"
      />
      <Navbar />

      <section className="mcp-hero">
        <div className="wrap mcp-hero__inner">
          <p className="eyebrow">Slidr MCP</p>
          <h1>A TikTok slideshow studio your agents can call from anywhere.</h1>
          <p className="mcp-hero__sub">
            Slidr MCP turns any agent into a TikTok slideshow studio. Connect Claude,
            ChatGPT, Cursor, or any MCP client, ask it to source images from Pinterest,
            build albums, and render captioned slides — then download the PNGs and post.
          </p>
          <div className="mcp-hero__cta">
            <a className="btn btn--primary" href="#connect">Connect a client</a>
            <Link className="btn btn--ghost" to="/dashboard/developer">Get an API key</Link>
          </div>
        </div>
      </section>

      <section className="mcp-section">
        <div className="wrap">
          <h2>Works with the clients you already use</h2>
          <p className="mcp-section__sub">
            Any client that speaks the Model Context Protocol over Streamable HTTP can add
            Slidr as a custom connector.
          </p>
          <div className="mcp-clients">
            {CLIENTS.map((c) => (
              <div className="mcp-client" key={c}>{c}</div>
            ))}
          </div>
        </div>
      </section>

      <section className="mcp-section" id="connect">
        <div className="wrap">
          <h2>Connect in three steps</h2>
          <ol className="mcp-steps">
            <li className="mcp-step">
              <div className="mcp-step__num">1</div>
              <div className="mcp-step__body">
                <h3>Open your client’s connector settings</h3>
                <p>
                  In Claude Desktop, go to Settings → Connectors → Add custom connector.
                  Cursor, Claude Code, and the rest expose the same idea under their MCP or
                  tools panel.
                </p>
              </div>
            </li>
            <li className="mcp-step">
              <div className="mcp-step__num">2</div>
              <div className="mcp-step__body">
                <h3>Paste the Slidr MCP server URL</h3>
                <p>Point the connector at the Slidr server:</p>
                <div className="mcp-url">
                  <code>{SERVER_URL}</code>
                </div>
              </div>
            </li>
            <li className="mcp-step">
              <div className="mcp-step__num">3</div>
              <div className="mcp-step__body">
                <h3>Sign in with your Slidr account</h3>
                <p>
                  Click Connect and the client opens your browser to sign in with your Slidr
                  account — the same Google login you use on the site. Approve the connection
                  and your agent now acts as you, scoped to your account. Prefer a token? Use
                  an API key from your{' '}
                  <Link to="/dashboard/developer">Developer settings</Link> as a Bearer token
                  instead.
                </p>
              </div>
            </li>
          </ol>
        </div>
      </section>

      <section className="mcp-section">
        <div className="wrap">
          <h2>What your agent can do</h2>
          <p className="mcp-section__sub">
            Every tool maps to a real Slidr API endpoint, so an agent can run the same flows
            you would in the dashboard.
          </p>
          <div className="mcp-tools">
            {TOOL_GROUPS.map((g) => (
              <div className="mcp-tool-group" key={g.title}>
                <h4>{g.title}</h4>
                <p className="mcp-tool-group__blurb">{g.blurb}</p>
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
        </div>
      </section>

      <section className="mcp-band">
        <div className="wrap mcp-band__inner">
          <h2>Hand your TikTok studio to an agent.</h2>
          <p>
            Connect a client to <code>{SERVER_URL}</code> and start building.
          </p>
          <Link className="btn btn--primary" to="/dashboard/developer">Get an API key</Link>
        </div>
      </section>

      <Footer />
    </>
  )
}
