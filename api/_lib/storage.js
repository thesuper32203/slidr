import { createClient } from '@supabase/supabase-js'

export const BUCKET = 'slidr-media'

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
