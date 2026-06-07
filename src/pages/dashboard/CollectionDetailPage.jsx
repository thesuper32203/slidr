import { Link, useParams } from 'react-router-dom'
import EmptyState from '../../components/dashboard/EmptyState'

export default function CollectionDetailPage() {
  const { collectionId } = useParams()

  return (
    <div className="dash-page">
      <header className="dash-head">
        <div>
          <Link className="dash-back" to="/dashboard/collections">← Collections</Link>
          <h1>Collection</h1>
          <p>Albums in this collection — one per search query.</p>
        </div>
      </header>

      <EmptyState
        title="No albums yet"
        message={`Albums for collection ${collectionId} will appear here once the MCP runs a search inside it.`}
      />
    </div>
  )
}
