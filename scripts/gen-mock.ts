// Derives src/mock/generated.json (RPC-shaped rows) from the mock JSON. Run: pnpm mock:gen
import { readFileSync, writeFileSync } from 'node:fs'
import { cosine, matchPct, tasteVector, topGenres, type Vec } from './taste.ts'

type ArtistIn = { slug: string; name: string; vector: Vec }
type PersonaIn = {
  handle: string; display_name: string; city: string; age: number; star_sign: string; listens_at: string
  joined_year: number; top_artists: string[]; concerts: string[]; starter: boolean
}
type ConcertIn = { slug: string; artist: string; venue: string; city: string; starts_at: string }

const dir = new URL('../src/mock/', import.meta.url)
const read = <T>(file: string): T => JSON.parse(readFileSync(new URL(file, dir), 'utf8')) as T

const artists = read<ArtistIn[]>('artists.json')
const personasIn = read<PersonaIn[]>('personas.json')
const concertsIn = read<ConcertIn[]>('concerts.json')

const artistVec = new Map(artists.map((a) => [a.name, a.vector]))
const vecOf = (name: string): Vec => {
  const v = artistVec.get(name)
  if (!v) throw new Error(`unknown artist: ${name}`)
  return v
}
const round = (x: number, dp = 6) => Number(x.toFixed(dp))

const personas = personasIn.map((p) => {
  const embedding = tasteVector(p.top_artists.map(vecOf), [5, 4, 3, 2, 1]).map((x) => round(x))
  return { ...p, embedding, top_genres: topGenres(embedding) }
})
const attendees = (slug: string) => personas.filter((p) => p.concerts.includes(slug))
const starters = personas.filter((p) => p.starter)

const concerts: Record<string, unknown[]> = {}
const matches: Record<string, Record<string, unknown[]>> = {}

for (const me of starters) {
  concerts[me.handle] = [...concertsIn]
    .sort((a, b) => Date.parse(a.starts_at) - Date.parse(b.starts_at))
    .map((c) => ({
      slug: c.slug,
      artist_name: c.artist,
      venue: c.venue,
      city: c.city,
      starts_at: c.starts_at,
      attendee_count: attendees(c.slug).length,
      fit_pct: matchPct(cosine(vecOf(c.artist), me.embedding)),
    }))

  matches[me.handle] = {}
  for (const c of concertsIn) {
    const scored = attendees(c.slug)
      .filter((o) => o.handle !== me.handle)
      .map((o) => ({ o, similarity: cosine(o.embedding, me.embedding) }))
    const byHandleAsc = (a: { o: { handle: string } }, b: { o: { handle: string } }) => a.o.handle.localeCompare(b.o.handle)
    const twins = [...scored].sort((a, b) => b.similarity - a.similarity || byHandleAsc(a, b)).slice(0, 5)
    const rest = scored.filter((s) => !twins.includes(s))
    const opposite = rest.sort((a, b) => a.similarity - b.similarity || byHandleAsc(a, b)).slice(0, 1)
    const row = ({ o, similarity }: (typeof scored)[number], kind: 'twin' | 'opposite', rank: number) => ({
      handle: o.handle,
      kind,
      rank,
      similarity: round(similarity),
      match_pct: matchPct(similarity),
      display_name: o.display_name,
      city: o.city,
      age: o.age,
      star_sign: o.star_sign,
      listens_at: o.listens_at,
      joined_year: o.joined_year,
      top_genres: o.top_genres,
      top_artists: o.top_artists,
      shared_genres: me.top_genres.filter((g) => o.top_genres.includes(g)),
      shared_artists: me.top_artists.filter((a) => o.top_artists.includes(a)),
    })
    matches[me.handle][c.slug] = [...twins.map((s, i) => row(s, 'twin', i + 1)), ...opposite.map((s) => row(s, 'opposite', 1))]
  }
}

const out = { personas: personas.map(({ concerts: _c, ...p }) => p), concerts, matches }
writeFileSync(new URL('generated.json', dir), JSON.stringify(out, null, 2) + '\n')

const check = (matches.juno?.['tame-impala'] ?? []) as { handle: string; kind: string; match_pct: number }[]
console.log('juno @ tame-impala:', check.map((m) => `${m.kind === 'opposite' ? 'opp ' : ''}${m.handle} ${m.match_pct}`).join(', '))
console.log('juno fit:', (concerts.juno as { slug: string; fit_pct: number }[]).map((c) => `${c.slug} ${c.fit_pct}`).join(', '))
