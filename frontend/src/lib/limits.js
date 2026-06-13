import { useEffect, useState } from 'react'
import { api } from './api'

// Free-tier lifetime caps, mirrored from backend/src/lib/limits.js. The backend
// is the source of truth and enforces them; these power the client-side
// pre-checks/upgrade prompts.
export const FREE_LIMITS = {
  albums: 5,
  imagesPerAlbum: 10,
  scriptCollections: 3,
  slideshows: 7,
}

// Cached across mounts so we don't refetch on every page. A limit value of
// null means unlimited (paid plan); the backend serializes Infinity as null.
let limitsCache = null

// Returns reached(key, count) -> true when the user is at/over the cap for that
// resource. While the plan is still loading, or when the cap is unlimited, it
// returns false; the backend's 403 (LIMIT_REACHED) remains the real gate.
export function useLimits() {
  const [limits, setLimits] = useState(limitsCache)
  useEffect(() => {
    let active = true
    api.get('/billing/status')
      .then((d) => { limitsCache = d.limits || FREE_LIMITS; if (active) setLimits(limitsCache) })
      .catch(() => {})
    return () => { active = false }
  }, [])
  return (key, count) => {
    if (!limits) return false
    const cap = limits[key]
    if (cap === null || cap === undefined) return false
    return count >= cap
  }
}
