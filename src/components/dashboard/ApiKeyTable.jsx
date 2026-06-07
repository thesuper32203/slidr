export default function ApiKeyTable({ keys = [] }) {
  if (keys.length === 0) {
    return (
      <p className="dash-card__note">
        No API keys yet. Create one to authenticate your MCP server against the slidr API.
      </p>
    )
  }

  return (
    <table className="key-table">
      <thead>
        <tr>
          <th>Name</th>
          <th>Key</th>
          <th>Last used</th>
          <th></th>
        </tr>
      </thead>
      <tbody>
        {keys.map((k) => (
          <tr key={k.id}>
            <td>{k.name}</td>
            <td className="key-table__mono">{k.prefix}••••••••</td>
            <td>{k.last_used_at ?? 'Never'}</td>
            <td>
              <button className="btn btn--ghost btn--sm" disabled>Revoke</button>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}
