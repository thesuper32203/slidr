export default function TikTokConnectCard({ connection, onDisconnect, isPro, onUpgrade }) {
  const connected = Boolean(connection?.connected)

  async function handleDisconnect() {
    await fetch('/api/tiktok/disconnect', { method: 'DELETE', credentials: 'include' })
    onDisconnect?.()
  }

  return (
    <div className="connect-card">
      <div className="connect-card__main">
        <div className="connect-card__icon">
          <svg viewBox="0 0 24 24" fill="currentColor">
            <path d="M16 3v3.2a4.8 4.8 0 0 0 4 4.7v3.1a7.8 7.8 0 0 1-4-1.1v5.3a6.2 6.2 0 1 1-6.2-6.2c.3 0 .6 0 .9.1v3.2a3 3 0 1 0 2.1 2.9V3H16z" />
          </svg>
        </div>
        <div>
          <h3>TikTok</h3>
          <p>
            {connected
              ? `Connected as @${connection.username}`
              : isPro
                ? 'Connect your TikTok account to automate slideshow posting.'
                : 'Auto-posting to TikTok is a Pro feature. Upgrade to connect your account.'}
          </p>
        </div>
      </div>
      {connected ? (
        <button className="btn btn--ghost btn--sm" onClick={handleDisconnect}>Disconnect</button>
      ) : isPro ? (
        <a className="btn btn--primary btn--sm" href="/api/tiktok/connect">Connect TikTok</a>
      ) : (
        <button className="btn btn--primary btn--sm" onClick={onUpgrade}>Upgrade to Pro</button>
      )}
    </div>
  )
}
