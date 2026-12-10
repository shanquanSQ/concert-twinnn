export type TasteDim = {
  key: string
  label: string
  value: number // -1..1, scaled so the largest |value| is 1
  group: 'genre' | 'trait'
}

export type Persona = {
  handle: string
  displayName: string
  city: string
  age: number
  starSign: string
  listensAt: string
  joinedYear: number
  topArtists: string[]
  topGenres: string[]
  dims: TasteDim[]
  avatarUrl: string | null
  onRepeat: string | null
}

export type Concert = {
  slug: string
  artistName: string
  venue: string
  city: string
  startsAt: string
  attendeeCount: number
  fitPct: number
}

export type Match = {
  handle: string
  kind: 'twin' | 'opposite'
  rank: number
  similarity: number
  matchPct: number
  displayName: string
  city: string
  age: number
  starSign: string
  listensAt: string
  joinedYear: number
  topGenres: string[]
  topArtists: string[]
  sharedGenres: string[]
  sharedArtists: string[]
  avatarUrl: string | null
}

export type ChatLine = { from: 'me' | 'them'; body: string }

// Row shapes of the Supabase RPCs (snake_case), as stored in src/mock/generated.json.
export type PersonaRow = {
  handle: string
  display_name: string
  city: string
  age: number
  star_sign: string
  listens_at: string
  joined_year: number
  top_artists: string[]
  top_genres: string[]
  embedding: number[]
  starter: boolean
  avatar_path?: string | null
  on_repeat?: string | null
}

export type ConcertRow = {
  slug: string
  artist_name: string
  venue: string
  city: string
  starts_at: string
  attendee_count: number
  fit_pct: number
}

export type MatchRow = {
  handle: string
  kind: 'twin' | 'opposite'
  rank: number
  similarity: number
  match_pct: number
  display_name: string
  city: string
  age: number
  star_sign: string
  listens_at: string
  joined_year: number
  top_genres: string[]
  top_artists: string[]
  shared_genres: string[]
  shared_artists: string[]
  avatar_path?: string | null
}

export type MockData = {
  personas: PersonaRow[]
  concerts: Record<string, ConcertRow[]>
  matches: Record<string, Record<string, MatchRow[]>>
}
