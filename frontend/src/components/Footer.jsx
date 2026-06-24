import { Link } from 'react-router-dom'

export default function Footer() {
  return (
    <footer className="footer">
      <div className="wrap">
        <div className="footer__grid">
          <div className="footer__brand">
            <Link className="logo" to="/" aria-label="Slidr home">
              <span>Slid<b>r</b></span>
            </Link>
            <p>The TikTok slideshow automation tool for AI-native creators. Pick photos, write captions, ship every day.</p>
          </div>
          <div className="footer__col">
            <h4>Product</h4>
            <ul>
              <li><a href="/#how">How it works</a></li>
              <li><a href="/#features">Features</a></li>
              <li><a href="/#pricing">Pricing</a></li>
              <li><a href="/#faq">FAQ</a></li>
            </ul>
          </div>
          <div className="footer__col">
            <h4>Guides</h4>
            <ul>
              <li><Link to="/how-to-make-a-tiktok-slideshow">Make a slideshow</Link></li>
              <li><Link to="/tiktok-photo-slideshow-ideas">Slideshow ideas</Link></li>
              <li><Link to="/how-to-schedule-tiktok-posts">Schedule posts</Link></li>
              <li><Link to="/tiktok-slideshow-vs-video">Slideshow vs video</Link></li>
              <li><Link to="/blog">Blog</Link></li>
            </ul>
          </div>
          <div className="footer__col">
            <h4>Get started</h4>
            <ul>
              <li><Link to="/onboarding">Start free</Link></li>
              <li><Link to="/login">Sign in</Link></li>
              <li><a href="#">Docs</a></li>
              <li><a href="#">MCP setup</a></li>
            </ul>
          </div>
        </div>
        <div className="footer__bar">
          <span>© 2026 Slidr. All rights reserved.</span>
          <div className="dots">
            <Link to="/privacy">Privacy</Link>
            <Link to="/terms">Terms</Link>
          </div>
        </div>
      </div>
    </footer>
  )
}
