import { Link } from 'react-router-dom'

export default function Banner() {
  return (
    <div className="banner">
      <div className="banner__inner">
        <span className="banner__pill">New</span>
        <Link to="/mcp">
          Automate your TikTok slideshows with AI{' '}
          <svg width="14" height="14" viewBox="0 0 14 14" fill="none" style={{ display: 'inline-block', verticalAlign: 'middle' }}>
            <path d="M3 7h8M7 3l4 4-4 4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </Link>
      </div>
    </div>
  )
}
