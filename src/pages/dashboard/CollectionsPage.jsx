import EmptyState from '../../components/dashboard/EmptyState'

export default function CollectionsPage() {
  return (
    <div className="dash-page">
      <header className="dash-head">
        <div>
          <h1>Collections</h1>
          <p>Your picture collections. Each album holds the images from one search query.</p>
        </div>
      </header>

      <EmptyState
        title="No collections yet"
        message="Collections are created by your MCP when it runs a search. Once it does, they'll show up here."
      />
    </div>
  )
}
