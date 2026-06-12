// Lifetime caps for free users. Every account is "free" until subscriptions
// exist, so these apply to everyone for now; gate on plan when paid tiers land.
export const FREE_LIMITS = {
  albums: 5,
  imagesPerAlbum: 10,
  scriptCollections: 3,
  slideshows: 7,
}

// 403 payload the frontend recognizes (code: 'LIMIT_REACHED') to show the
// "upgrade your account" prompt instead of a generic error.
export function limitResponse(res, resource, limit, message) {
  return res.status(403).json({
    error: message,
    code: 'LIMIT_REACHED',
    resource,
    limit,
  })
}
