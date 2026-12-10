import type { SupabaseClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL
const key = import.meta.env.VITE_SUPABASE_ANON_KEY
let client: Promise<SupabaseClient> | undefined

function tabId(): string {
  try {
    let id = sessionStorage.getItem('ct-tab')
    if (!id) sessionStorage.setItem('ct-tab', (id = Math.random().toString(36).slice(2, 10)))
    return id
  } catch {
    return 'default'
  }
}

// One persona per tab: the session lives in sessionStorage, and auth-js names its cross-tab
// BroadcastChannel after storageKey, so a per-tab key keeps tabs from signing each other in or out.
export const AUTH_STORAGE_KEY = `sb-ct-auth-${tabId()}`

// null without both vars: data.ts then serves the mock. supabase-js is a lazy chunk (initial JS budget).
// No retries, so a failing call falls back at once.
export const loadSupabase =
  url && key
    ? () =>
        (client ??= import('@supabase/supabase-js').then(({ createClient }) =>
          createClient(url, key, {
            db: { timeout: 2500, retry: false },
            auth: { storage: sessionStorage, storageKey: AUTH_STORAGE_KEY, persistSession: true, detectSessionInUrl: false },
          }),
        ))
    : null

export const publicUrl = (bucket: string, path: string) => `${url}/storage/v1/object/public/${bucket}/${path}`
