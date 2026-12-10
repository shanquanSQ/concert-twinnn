import type { SupabaseClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL
const key = import.meta.env.VITE_SUPABASE_ANON_KEY
let client: Promise<SupabaseClient> | undefined

// null without both vars: data.ts then serves the mock. supabase-js is a lazy chunk (initial JS budget).
// No retries, so a failing call falls back at once.
export const loadSupabase =
  url && key
    ? () =>
        (client ??= import('@supabase/supabase-js').then(({ createClient }) =>
          createClient(url, key, { db: { timeout: 2500, retry: false } }),
        ))
    : null
