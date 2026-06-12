// Mirrors backend/src/lib/limits.js — free-tier lifetime caps. Used for
// pre-checks/UX; the backend is the source of truth and enforces them.
export const FREE_LIMITS = {
  albums: 5,
  imagesPerAlbum: 10,
  scriptCollections: 3,
  slideshows: 7,
}
