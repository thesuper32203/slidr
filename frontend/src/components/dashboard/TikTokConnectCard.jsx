export default function TikTokConnectCard({ connection, onDisconnect }) {
  const accounts = connection?.accounts ?? []

  async function handleDisconnect(openId) {
    await fetch('/api/tiktok/disconnect', {
      method: 'DELETE',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ open_id: openId }),
    })
    onDisconnect?.()
  }

  const TikTokIcon = (
    <div className="connect-card__icon">
      <svg viewBox="0 0 24 24" fill="currentColor">
        <path d="M16 3v3.2a4.8 4.8 0 0 0 4 4.7v3.1a7.8 7.8 0 0 1-4-1.1v5.3a6.2 6.2 0 1 1-6.2-6.2c.3 0 .6 0 .9.1v3.2a3 3 0 1 0 2.1 2.9V3H16z" />
      </svg>
    </div>
  )

  if (accounts.length === 0) {
    return (
      <div className="connect-card">
        <div className="connect-card__main">
          {TikTokIcon}
          <div>
            <h3>TikTok</h3>
            <p>Connect your TikTok account to automate slideshow posting.</p>
          </div>
        </div>
        <a className="btn btn--primary btn--sm" href="/api/tiktok/connect">Connect TikTok</a>
      </div>
    )
  }

  return (
    <div>
      {accounts.map((acct) => (
        <div className="connect-card" key={acct.open_id}>
          <div className="connect-card__main">
            {acct.avatar_url ? (
              <img className="connect-card__icon" src={acct.avatar_url} alt="" />
            ) : (
              TikTokIcon
            )}
            <div>
              <h3>TikTok</h3>
              <p>Connected as @{acct.username}</p>
            </div>
          </div>
          <button
            className="btn btn--ghost btn--sm"
            onClick={() => handleDisconnect(acct.open_id)}
          >
            Disconnect
          </button>
        </div>
      ))}
      <a className="connect-card__add" href="/api/tiktok/connect">+ Add another account</a>
    </div>
  )
}
