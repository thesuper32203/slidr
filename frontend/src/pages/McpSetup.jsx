import { Link } from 'react-router-dom'
import Navbar from '../components/Navbar'
import Footer from '../components/Footer'

const CONFIG = `{
  "mcpServers": {
    "slidr": {
      "type": "http",
      "url": "https://slidr.cloud/api/mcp",
      "headers": {
        "Authorization": "Bearer YOUR_API_KEY"
      }
    }
  }
}`

export default function McpSetup() {
  return (
    <>
      <Navbar />

      <section className="legal-hero">
        <div className="wrap legal-hero__inner">
          <p className="eyebrow">Model Context Protocol</p>
          <h1>Connect Slidr to your coding agent</h1>
          <p className="mcp-sub">
            Slidr runs an MCP server, so you can search images, build albums, and render
            TikTok slideshows straight from Claude Code, Cursor, or any MCP-compatible agent.
            Get set up in three steps.
          </p>
        </div>
      </section>

      <div className="wrap">
        <ol className="mcp-steps">
          <li className="mcp-step">
            <div className="mcp-step__num">1</div>
            <div className="mcp-step__body">
              <h2>Get your API key</h2>
              <p>
                Sign in and open the{' '}
                <Link to="/dashboard/developer">Developer</Link> page in your dashboard.
                Create an API key and copy it — you’ll paste it into your agent’s config as
                a Bearer token.
              </p>
            </div>
          </li>

          <li className="mcp-step">
            <div className="mcp-step__num">2</div>
            <div className="mcp-step__body">
              <h2>Add the Slidr MCP server to your agent</h2>
              <p>
                Add this to your agent’s MCP configuration (e.g. <code>.mcp.json</code> for
                Claude Code, or the MCP settings in Cursor), replacing
                {' '}<code>YOUR_API_KEY</code> with the key from step 1:
              </p>
              <pre className="mcp-code"><code>{CONFIG}</code></pre>
            </div>
          </li>

          <li className="mcp-step">
            <div className="mcp-step__num">3</div>
            <div className="mcp-step__body">
              <h2>Restart and verify</h2>
              <p>
                Restart your agent so it loads the new server. Then ask it to run the
                {' '}<code>verify_connection</code> tool, or simply{' '}
                <em>“list my Slidr albums.”</em> Once it responds, you can search images,
                create albums, and build slideshows entirely from chat.
              </p>
            </div>
          </li>
        </ol>

        <div className="mcp-cta">
          <Link className="btn btn--primary" to="/dashboard/developer">Get your API key</Link>
          <Link className="btn btn--ghost" to="/">Back to home</Link>
        </div>
      </div>

      <Footer />
    </>
  )
}
