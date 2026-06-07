import { Link, useParams } from 'react-router-dom'
import EmptyState from '../../components/dashboard/EmptyState'

export default function SlideshowDetailPage() {
  const { slideshowId } = useParams()

  return (
    <div className="dash-page">
      <header className="dash-head">
        <div>
          <Link className="dash-back" to="/dashboard/slideshows">← Slideshows</Link>
          <h1>Slideshow</h1>
          <p>The slides used for this prompt.</p>
        </div>
      </header>

      <EmptyState
        title="No slides yet"
        message={`Slides for slideshow ${slideshowId} will appear here once the MCP renders them.`}
      />
    </div>
  )
}
