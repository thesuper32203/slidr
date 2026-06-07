import { Link, useParams } from 'react-router-dom'
import EmptyState from '../../components/dashboard/EmptyState'

export default function AlbumDetailPage() {
  const { collectionId, albumId } = useParams()

  return (
    <div className="dash-page">
      <header className="dash-head">
        <div>
          <Link className="dash-back" to={`/dashboard/collections/${collectionId}`}>← Albums</Link>
          <h1>Album</h1>
          <p>Images pulled from this album's search query.</p>
        </div>
      </header>

      <EmptyState
        title="No images yet"
        message={`Images for album ${albumId} will appear here once the MCP ingests search results.`}
      />
    </div>
  )
}
