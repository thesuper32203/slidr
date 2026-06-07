import EmptyState from '../../components/dashboard/EmptyState'

export default function SlideshowsPage() {
  return (
    <div className="dash-page">
      <header className="dash-head">
        <div>
          <h1>Slideshows</h1>
          <p>Every slideshow you've generated. Each one holds the slides built for a single prompt.</p>
        </div>
      </header>

      <EmptyState
        title="No slideshows yet"
        message="Slideshows are built by your MCP from a prompt. When one is ready, it'll appear here."
      />
    </div>
  )
}
