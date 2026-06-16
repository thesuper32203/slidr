import { createClient } from '@supabase/supabase-js'

const BUCKET = 'slidr-media'
const TIKTOK_BUCKET = 'tiktok-media'

const url = process.env.SUPABASE_URL
const key = process.env.SUPABASE_SERVICE_ROLE_KEY

const client = url && key
  ? createClient(url, key, { auth: { persistSession: false } })
  : null

export function storageReady() {
  return Boolean(client)
}

export function bucket() {
  return client.storage.from(BUCKET)
}

export async function signView(path, expiresIn = 3600) {
  if (!client || !path) return null
  const { data } = await client.storage.from(BUCKET).createSignedUrl(path, expiresIn)
  return data?.signedUrl ?? null
}

export async function deleteTikTokImages(slideIds) {
  if (!client || !slideIds.length) return
  const paths = slideIds.map((id) => `${id}.jpg`)
  await client.storage.from(TIKTOK_BUCKET).remove(paths)
}

export async function uploadTikTokImage(slideId, buffer) {
  if (!client) return null
  const path = `${slideId}.jpg`
  const { error } = await client.storage.from(TIKTOK_BUCKET).upload(path, buffer, {
    contentType: 'image/jpeg',
    upsert: true,
  })
  return error ? null : path
}

// Returns a map of { path -> signedUrl } in one batch request
export async function signViewBatch(paths, expiresIn = 3600) {
  if (!client || !paths.length) return {}
  const { data } = await client.storage.from(BUCKET).createSignedUrls(paths, expiresIn)
  const map = {}
  for (const entry of data ?? []) {
    if (entry.signedUrl) map[entry.path] = entry.signedUrl
  }
  return map
}
