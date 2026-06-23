import { Link } from 'react-router-dom'
import Navbar from '../components/Navbar'
import Footer from '../components/Footer'
import SeoHead from '../components/SeoHead'

export default function Privacy() {
  return (
    <>
      <SeoHead
        title="Privacy Policy | Slidr"
        description="How Slidr collects, uses, and protects your data when you use our TikTok slideshow automation tool. We don't sell your data or train models on your photos."
        path="/privacy"
        ogType="website"
      />
      <Navbar />

      <section className="legal-hero">
        <div className="wrap legal-hero__inner">
          <p className="eyebrow">Legal</p>
          <h1>Privacy Policy</h1>
          <div className="legal-hero__meta">
            <span>Last updated <b>June 4, 2026</b></span>
            <span>·</span>
            <span>Effective <b>June 4, 2026</b></span>
          </div>
        </div>
      </section>

      <div className="wrap">
        <div className="legal__layout">

          <aside className="legal__toc">
            <h4>On this page</h4>
            <ul>
              <li><a href="#overview">Overview</a></li>
              <li><a href="#collect">Information we collect</a></li>
              <li><a href="#use">How we use it</a></li>
              <li><a href="#content">Your photos &amp; content</a></li>
              <li><a href="#ai">AI processing</a></li>
              <li><a href="#sharing">Sharing &amp; disclosure</a></li>
              <li><a href="#retention">Data retention</a></li>
              <li><a href="#rights">Your rights</a></li>
              <li><a href="#security">Security</a></li>
              <li><a href="#changes">Changes</a></li>
              <li><a href="#contact">Contact</a></li>
            </ul>
          </aside>

          <article className="legal__body">
            <p className="legal__intro">This Privacy Policy explains what information Slidr ("we", "us") collects when you use our TikTok slideshow automation tool, how we use it, and the choices you have. We keep data collection to what we need to render your slideshows and run your account — nothing more.</p>

            <section id="overview">
              <span className="legal__num">01</span>
              <h2>Overview</h2>
              <p>Slidr helps creators turn photos and captions into finished slideshows. To do that, we process the content you upload, the captions you write, and basic account and usage information. We do not sell your personal data, and we do not use your uploaded photos to train third-party models.</p>
            </section>

            <section id="collect">
              <span className="legal__num">02</span>
              <h2>Information we collect</h2>
              <h3>Information you provide</h3>
              <ul>
                <li><b>Account details</b> — your name, email address, and password (stored hashed) when you sign up.</li>
                <li><b>Billing information</b> — handled by our payment processor; we store only a token and the last four digits of your card.</li>
                <li><b>Content</b> — photos, collections, captions (hooks, body, CTAs), and project settings you create in Slidr.</li>
              </ul>
              <h3>Information collected automatically</h3>
              <ul>
                <li><b>Usage data</b> — features used, slideshows rendered, and general activity, used to improve the product.</li>
                <li><b>Device &amp; log data</b> — browser type, IP address, and timestamps for security and diagnostics.</li>
                <li><b>Cookies</b> — essential cookies to keep you signed in and remember preferences.</li>
              </ul>
            </section>

            <section id="use">
              <span className="legal__num">03</span>
              <h2>How we use your information</h2>
              <ul>
                <li>To render, store, and export your slideshows.</li>
                <li>To provide AI caption assistance when you request it.</li>
                <li>To operate your account, process payments, and provide support.</li>
                <li>To maintain security, prevent abuse, and debug issues.</li>
                <li>To send service updates and, if you opt in, product news.</li>
              </ul>
            </section>

            <section id="content">
              <span className="legal__num">04</span>
              <h2>Your photos &amp; content</h2>
              <p>The photos and captions you upload belong to you. We process them solely to provide the service — building, rendering, and exporting your slideshows. We do not publish your content, share it publicly, or sell it. You can delete individual assets, collections, or your entire library at any time from your account.</p>
              <div className="legal__note">
                <p>We never use your uploaded photos to train AI models — yours or anyone else's.</p>
              </div>
            </section>

            <section id="ai">
              <span className="legal__num">05</span>
              <h2>AI processing</h2>
              <p>When you use AI caption assist or connect Slidr to agents over MCP, the relevant prompt text and context are processed to generate output. This may involve trusted third-party model providers acting as our processors under contract. These providers are not permitted to use your data to train their models, and we send only the minimum information needed to fulfill your request.</p>
            </section>

            <section id="sharing">
              <span className="legal__num">06</span>
              <h2>Sharing &amp; disclosure</h2>
              <p>We share information only in these limited cases:</p>
              <ul>
                <li><b>Service providers</b> — hosting, storage, payment, and analytics partners who process data on our behalf under contract.</li>
                <li><b>Legal requirements</b> — when required by law, regulation, or valid legal process.</li>
                <li><b>Business transfers</b> — in connection with a merger, acquisition, or sale of assets, with notice to you.</li>
              </ul>
              <p>We do not sell your personal information or share it for cross-context behavioral advertising.</p>
            </section>

            <section id="retention">
              <span className="legal__num">07</span>
              <h2>Data retention</h2>
              <p>We keep your content and account data for as long as your account is active. When you delete content it is removed from active systems promptly and purged from backups within 30 days. If you close your account, we delete or anonymize your personal data except where we must retain it for legal, tax, or security reasons.</p>
            </section>

            <section id="rights">
              <span className="legal__num">08</span>
              <h2>Your rights</h2>
              <p>Depending on where you live, you may have the right to:</p>
              <ul>
                <li>Access, correct, or delete your personal data.</li>
                <li>Export a copy of your data in a portable format.</li>
                <li>Object to or restrict certain processing.</li>
                <li>Withdraw consent for optional communications at any time.</li>
              </ul>
              <p>To exercise any of these, email <a href="mailto:privacy@slidr.app">privacy@slidr.app</a>. We respond within 30 days.</p>
            </section>

            <section id="security">
              <span className="legal__num">09</span>
              <h2>Security</h2>
              <p>We protect your data with encryption in transit and at rest, scoped access controls, and regular security reviews. No system is perfectly secure, but we work hard to safeguard your information and will notify you and the relevant authorities of any breach as required by law.</p>
            </section>

            <section id="changes">
              <span className="legal__num">10</span>
              <h2>Changes to this policy</h2>
              <p>We may update this policy as Slidr evolves. When we make material changes, we will update the date above and notify you by email or in-app before the changes take effect. Continued use of Slidr after that means you accept the updated policy.</p>
            </section>

            <section id="contact">
              <span className="legal__num">11</span>
              <h2>Contact us</h2>
              <p>Questions about privacy or your data? Reach us at <a href="mailto:privacy@slidr.app">privacy@slidr.app</a>. You can also review our <Link to="/terms">Terms of Service</Link>.</p>
            </section>
          </article>

        </div>
      </div>

      <Footer />
    </>
  )
}
