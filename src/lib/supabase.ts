import { createClient } from '@supabase/supabase-js'

// Not imported anywhere yet: the wire-up ticket (#9) brings it into the bundle.
export const supabase = createClient(import.meta.env.VITE_SUPABASE_URL, import.meta.env.VITE_SUPABASE_ANON_KEY)
