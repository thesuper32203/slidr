import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { api } from '../../lib/api'
import EmptyState from '../../components/dashboard/EmptyState'

export default function SlideshowDetailPage() {
  const { slideshowId } = useParams()

  const [slideshow, setSlideshow] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    api.get(`/slideshows/${slideshowId}`)
      .then((data) => { if (active) setSlideshow(data.slideshow) })
      .catch((e) => { if (active) setError(e.message) })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [slideshowId])

  if (loading) return <div className="dash-page"><p className="dash-card__note">Loading…</p></div>
  if (error) return <div className="dash-page"><Link className="dash-back" to="/dashboard/slideshows">← Slideshows</Link><p className="auth-error">{error}</p></div>

  const slides = slideshow?.slides || []

  return (
    <div className="dash-page">
      <header className="dash-head">
        <div>
          <Link className="dash-back" to="/dashboard/slideshows">← Slideshows</Link>
          <h1>{slideshow?.name || 'Slideshow'}</h1>
          <p>The slides used for this prompt.</p>
        </div>
      </header>

      {slides.length === 0 ? (
        <EmptyState
          title="No slides yet"
          message="Slides for this slideshow will appear here once the MCP renders them."
        />
      ) : (
        <div className="picture-section">
          <h2 className="picture-section__head">Slides <span>{slides.length}</span></h2>
          <div className="picture-grid">
            {slides.map((s) => (
              <div key={s.id} className="picture">
                {s.image && <img src={s.image} alt={s.caption || ''} loading="lazy" />}
                {s.caption && <p className="dash-card__note" style={{ marginTop: '6px' }}>{s.caption}</p>}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
