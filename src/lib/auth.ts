// Mock persona login: one click signs in as `<handle>@concert-twinnnn.test` with the public demo password.
import { useSyncExternalStore } from 'react'
import type { Session as AuthSession, SupabaseClient } from '@supabase/supabase-js'
import { AUTH_STORAGE_KEY, loadSupabase } from './supabase'

export type Session = { handle: string } | null

const DOMAIN = '@concert-twinnnn.test'
const PASSWORD = 'twinnnn-demo'

const toSession = (email: string | undefined): Session =>
  email?.endsWith(DOMAIN) ? { handle: email.slice(0, -DOMAIN.length) } : null

// Read synchronously so a reload renders the logged-in view on the first paint, before supabase-js loads.
function stored(): Session {
  try {
    const raw = sessionStorage.getItem(AUTH_STORAGE_KEY)
    return raw ? toSession((JSON.parse(raw) as AuthSession).user?.email) : null
  } catch {
    return null
  }
}

let session: Session = loadSupabase ? stored() : null
const listeners = new Set<() => void>()

function set(next: Session) {
  if (next?.handle === session?.handle) return
  session = next
  listeners.forEach((notify) => notify())
}

let hooked: Promise<SupabaseClient> | undefined
function client(): Promise<SupabaseClient> {
  if (!loadSupabase) return Promise.reject(new Error('Supabase is not configured'))
  return (hooked ??= loadSupabase().then((db) => {
    db.auth.onAuthStateChange((_event, s) => set(toSession(s?.user?.email)))
    return db
  }))
}

// With a stored session, follow auth-js (expired refresh token -> signed out). A fresh tab makes no auth call.
if (session) client().catch(() => {})

export const authAvailable = !!loadSupabase

export const getSession = (): Session => session

function subscribe(onChange: () => void): () => void {
  listeners.add(onChange)
  return () => listeners.delete(onChange)
}

export function useSession(): Session {
  return useSyncExternalStore(subscribe, getSession)
}

let signingIn: { handle: string; done: Promise<void> } | undefined

export function signInAs(handle: string): Promise<void> {
  if (session?.handle === handle) return Promise.resolve()
  if (signingIn?.handle === handle) return signingIn.done
  const done = client()
    .then((db) => db.auth.signInWithPassword({ email: handle + DOMAIN, password: PASSWORD }))
    .then(({ data, error }) => {
      if (error) throw error
      set(toSession(data.user?.email))
    })
    .finally(() => {
      if (signingIn?.done === done) signingIn = undefined
    })
  signingIn = { handle, done }
  return done
}

export async function signOut(): Promise<void> {
  const db = await client()
  // Local scope drops this tab's session before it calls the server, so a network error still logs out.
  await db.auth.signOut({ scope: 'local' })
  set(null)
}
