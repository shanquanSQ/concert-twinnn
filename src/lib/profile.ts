// Logged-in profile actions. Unlike data.ts these throw; they never fall back to the mock.
import { loadSupabase } from './supabase'

const AVATAR_TYPES: Record<string, string> = { 'image/png': 'png', 'image/jpeg': 'jpg', 'image/webp': 'webp' }
const AVATAR_MAX_BYTES = 1024 * 1024
export const AVATAR_ACCEPT = Object.keys(AVATAR_TYPES).join(',')

async function client() {
  if (!loadSupabase) throw new Error('Supabase is not configured')
  return loadSupabase()
}

export async function syncTaste(onRepeat: string | null) {
  const db = await client()
  const { data, error } = await db.functions.invoke('sync-taste', { body: { on_repeat: onRepeat } })
  if (error) throw error
  return {
    embedding: data.embedding as number[],
    topGenres: data.top_genres as string[],
    onRepeat: data.on_repeat as string | null,
    syncedAt: data.synced_at as string,
  }
}

/** Uploads to the caller's folder, points their persona at it and returns the public URL. */
export async function uploadAvatar(file: File): Promise<string> {
  const ext = AVATAR_TYPES[file.type]
  if (!ext) throw new Error('Use a PNG, JPEG or WebP image')
  if (file.size > AVATAR_MAX_BYTES) throw new Error('Image must be 1 MB or smaller')
  const db = await client()
  const handle = (await db.auth.getSession()).data.session?.user.email?.split('@')[0]
  if (!handle) throw new Error('Log in to upload an avatar')

  const bucket = db.storage.from('avatars')
  const path = `${handle}/avatar-${Date.now()}.${ext}`
  const uploaded = await bucket.upload(path, file, { contentType: file.type, cacheControl: '31536000' })
  if (uploaded.error) throw uploaded.error
  const saved = await db.rpc('set_avatar', { p_path: path })
  if (saved.error) throw saved.error
  return bucket.getPublicUrl(path).data.publicUrl
}

export async function listArtists(): Promise<string[]> {
  const { data, error } = await (await client()).from('artists').select('name').order('name')
  if (error) throw error
  return data.map((a) => a.name as string)
}
