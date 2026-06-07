import { Link, useParams } from 'react-router-dom'
import EmptyState from '../../components/dashboard/EmptyState'

export default function AlbumDetailPage() {
  const { albumId } = useParams()

  return (
    <div className="dash-page">
      <header className="dash-head">
        <div>
          <Link className="dash-back" to="/dashboard/collections">← Collections</Link>
          <h1>Album</h1>
          <p>Pictures collected in this album.</p>
        </div>
      </header>

      <EmptyState
        title="No pictures yet"
        message={`Pictures for album ${albumId} will appear here once the MCP ingests search results.`}
      />
    </div>
  )
}
