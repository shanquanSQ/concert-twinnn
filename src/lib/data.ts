// The only module the UI imports data from. Backed by src/mock for now; the async signatures are final.
import { DIMS, DIM_LABELS, GENRE_DIMS } from '../../scripts/taste.ts'
import chat from '../mock/chat.json'
import type { ChatLine, Concert, ConcertRow, Match, MatchRow, MockData, Persona, PersonaRow, TasteDim } from './types'

let mock: Promise<MockData> | undefined
const loadMock = (): Promise<MockData> =>
  (mock ??= import('../mock/generated.json').then((m) => m.default as unknown as MockData))

export function toDims(embedding: number[]): TasteDim[] {
  const max = Math.max(...embedding.map(Math.abs)) || 1
  return DIMS.map((key, i) => ({
    key,
    label: DIM_LABELS[key],
    value: embedding[i] / max,
    group: i < GENRE_DIMS ? 'genre' : 'trait',
  }))
}

export const toPersona = (r: PersonaRow): Persona => ({
  handle: r.handle,
  displayName: r.display_name,
  city: r.city,
  age: r.age,
  starSign: r.star_sign,
  listensAt: r.listens_at,
  joinedYear: r.joined_year,
  topArtists: r.top_artists,
  topGenres: r.top_genres,
  dims: toDims(r.embedding),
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
})

/** Starter personas only (the ones the page can view as). */
export async function listPersonas(): Promise<Persona[]> {
  const { personas } = await loadMock()
  return personas.filter((p) => p.starter).map(toPersona)
}

/** All concerts with this persona's fit, ordered by date. */
export async function listConcerts(handle: string): Promise<Concert[]> {
  const { concerts } = await loadMock()
  return (concerts[handle] ?? []).map(toConcert).sort((a, b) => Date.parse(a.startsAt) - Date.parse(b.startsAt))
}

/** Up to 5 twins (rank 1..5), then 0..1 opposite. */
export async function getMatches(handle: string, concertSlug: string): Promise<Match[]> {
  const { matches } = await loadMock()
  return (matches[handle]?.[concertSlug] ?? []).map(toMatch)
}

const threads = chat as ChatLine[][]

/** Scripted preview thread: the opposite gets the last thread, twins share the others. */
export function getChatPreview(match: Match, concert: Concert): ChatLine[] {
  const twinThreads = threads.length - 1
  const hash = [...match.handle].reduce((h, ch) => h + ch.charCodeAt(0), 0)
  const thread = match.kind === 'opposite' ? threads[twinThreads] : threads[hash % twinThreads]
  const fill = (s: string) => s.replaceAll('{artist}', concert.artistName).replaceAll('{concert}', `${concert.artistName} at ${concert.venue}`)
  return thread.map((l) => ({ from: l.from, body: fill(l.body) }))
}
