// The only module the UI imports data from. Reads Supabase, with src/mock as the fallback.
import { DIMS, DIM_LABELS, GENRE_DIMS } from '../../scripts/taste.ts'
import type { SupabaseClient } from '@supabase/supabase-js'
import chat from '../mock/chat.json'
import { loadSupabase, publicUrl } from './supabase'
import type { ChatLine, Concert, ConcertRow, Match, MatchRow, MockData, Persona, PersonaRow, TasteDim } from './types'

let mock: Promise<MockData> | undefined
const loadMock = (): Promise<MockData> =>
  (mock ??= import('../mock/generated.json').then((m) => m.default as unknown as MockData))

// The DB has no starter flag. Order here is the switcher order.
export const STARTERS = ['juno', 'mika', 'ravi', 'ines']

let mocked = false
const mockedListeners = new Set<() => void>()

/** True once any call has been served from the mock. */
export const isMockData = () => mocked

export function subscribeMockData(onChange: () => void): () => void {
  mockedListeners.add(onChange)
  return () => mockedListeners.delete(onChange)
}

/** Live rows, or the mock's when there is no client, the call fails or times out, or nothing comes back. */
async function load<Row>(
  query: (db: SupabaseClient) => PromiseLike<{ data: unknown; error: unknown }>,
  fallback: (data: MockData) => Row[],
): Promise<Row[]> {
  if (loadSupabase) {
    try {
      const { data, error } = await query(await loadSupabase())
      if (error || !Array.isArray(data) || !data.length) throw error ?? new Error('no rows')
      return data as Row[]
    } catch (error) {
      console.warn('Supabase call failed, using mock data', error)
    }
  }
  mocked = true
  mockedListeners.forEach((notify) => notify())
  return fallback(await loadMock())
}

export function toDims(embedding: number[]): TasteDim[] {
  const max = Math.max(...embedding.map(Math.abs)) || 1
  return DIMS.map((key, i) => ({
    key,
    label: DIM_LABELS[key],
    value: embedding[i] / max,
    group: i < GENRE_DIMS ? 'genre' : 'trait',
  }))
}

// avatar_path is absent until the auth-era migration is live.
const avatarUrl = (path: string | null | undefined) => (path ? publicUrl('avatars', path) : null)

// PostgREST returns a pgvector column as a "[...]" string.
type RawPersonaRow = Omit<PersonaRow, 'embedding'> & { embedding: number[] | string }

export const toPersona = (r: RawPersonaRow): Persona => ({
  handle: r.handle,
  displayName: r.display_name,
  city: r.city,
  age: r.age,
  starSign: r.star_sign,
  listensAt: r.listens_at,
  joinedYear: r.joined_year,
  topArtists: r.top_artists,
  topGenres: r.top_genres,
  dims: toDims(typeof r.embedding === 'string' ? (JSON.parse(r.embedding) as number[]) : r.embedding),
  avatarUrl: avatarUrl(r.avatar_path),
  onRepeat: r.on_repeat ?? null,
})

export const toConcert = (r: ConcertRow): Concert => ({
  slug: r.slug,
  artistName: r.artist_name,
  venue: r.venue,
  city: r.city,
  startsAt: r.starts_at,
  attendeeCount: r.attendee_count,
  fitPct: r.fit_pct,
})

export const toMatch = (r: MatchRow): Match => ({
  handle: r.handle,
  kind: r.kind,
  rank: r.rank,
  similarity: r.similarity,
  matchPct: r.match_pct,
  displayName: r.display_name,
  city: r.city,
  age: r.age,
  starSign: r.star_sign,
  listensAt: r.listens_at,
  joinedYear: r.joined_year,
  topGenres: r.top_genres,
  topArtists: r.top_artists,
  sharedGenres: r.shared_genres,
  sharedArtists: r.shared_artists,
  avatarUrl: avatarUrl(r.avatar_path),
})

/** Starter personas only (the ones the page can view as). */
export async function listPersonas(): Promise<Persona[]> {
  const rows = await load<RawPersonaRow>(
    (db) => db.from('personas').select('*').in('handle', STARTERS),
    (m) => m.personas.filter((p) => p.starter),
  )
  return rows.sort((a, b) => STARTERS.indexOf(a.handle) - STARTERS.indexOf(b.handle)).map(toPersona)
}

/** Any of the 24 personas. */
export async function getPersona(handle: string): Promise<Persona | undefined> {
  const rows = await load<RawPersonaRow>(
    (db) => db.from('personas').select('*').eq('handle', handle),
    (m) => m.personas.filter((p) => p.handle === handle),
  )
  return rows[0] && toPersona(rows[0])
}

/** All concerts with this persona's fit, ordered by date. */
export async function listConcerts(handle: string): Promise<Concert[]> {
  const rows = await load<ConcertRow>(
    (db) => db.rpc('list_concerts', { p_handle: handle }),
    (m) => m.concerts[handle] ?? [],
  )
  return rows.map(toConcert).sort((a, b) => Date.parse(a.startsAt) - Date.parse(b.startsAt))
}

/** Up to 5 twins (rank 1..5), then 0..1 opposite. */
export async function getMatches(handle: string, concertSlug: string): Promise<Match[]> {
  const rows = await load<MatchRow>(
    (db) => db.rpc('concert_twins', { p_handle: handle, p_concert_slug: concertSlug }),
    (m) => m.matches[handle]?.[concertSlug] ?? [],
  )
  return rows.map(toMatch)
}

// Session-only calls: they throw instead of falling back to the mock.
async function rpc<T>(fn: string, args?: Record<string, unknown>): Promise<T> {
  if (!loadSupabase) throw new Error('Supabase is not configured')
  const { data, error } = await (await loadSupabase()).rpc(fn, args)
  if (error) throw error
  return data as T
}

/** Concerts the logged-in persona is going to; seeded attendance cannot be left. */
export const myConcerts = () => rpc<{ slug: string; seeded: boolean }[]>('my_concerts').then((rows) => rows ?? [])

export const joinConcert = (slug: string) => rpc<void>('join_concert', { p_concert_slug: slug })

export const leaveConcert = (slug: string) => rpc<void>('leave_concert', { p_concert_slug: slug })

const threads = chat as ChatLine[][]

/** Scripted preview thread: the opposite gets the last thread, twins share the others. */
export function getChatPreview(match: Match, concert: Concert): ChatLine[] {
  const twinThreads = threads.length - 1
  const hash = [...match.handle].reduce((h, ch) => h + ch.charCodeAt(0), 0)
  const thread = match.kind === 'opposite' ? threads[twinThreads] : threads[hash % twinThreads]
  const fill = (s: string) => s.replaceAll('{artist}', concert.artistName).replaceAll('{concert}', `${concert.artistName} at ${concert.venue}`)
  return thread.map((l) => ({ from: l.from, body: fill(l.body) }))
}
