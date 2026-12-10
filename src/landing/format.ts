import type { Concert, Match, Persona } from '@/lib/types'

const dateFmt = new Intl.DateTimeFormat('en-GB', {
  weekday: 'short',
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  hour12: false,
  timeZone: 'Asia/Singapore',
})

export function formatDate(iso: string): string {
  return dateFmt.format(new Date(iso))
}

export function signed(n: number): string {
  return n > 0 ? `+${n}` : String(n)
}

export function revealKey(handle: string, concertSlug: string): string {
  return `${handle}:${concertSlug}`
}

export function bestFit(concerts: Concert[]): Concert | undefined {
  return concerts.reduce<Concert | undefined>((best, c) => (!best || c.fitPct > best.fitPct ? c : best), undefined)
}

export function matchesQuery(c: Concert, query: string): boolean {
  const q = query.trim().toLowerCase()
  if (!q) return true
  return [c.artistName, c.venue, c.city].some((s) => s.toLowerCase().includes(q))
}

export function connections(me: Persona, m: Match): string[] {
  if (m.kind === 'opposite') {
    const mine = me.topGenres[0]
    const theirs = m.topGenres[0]
    const out: string[] = []
    if (mine && theirs) out.push(`You live in ${mine}; they live in ${theirs}`)
    if (m.topArtists[0]) out.push(`They have ${m.topArtists[0]} on repeat, which never shows up in yours`)
    out.push(`Only ${m.matchPct}% in common: a wildcard worth saying hi to`)
    return out
  }
  const out: string[] = []
  const [a, b] = m.sharedArtists
  if (a && b) out.push(`You both jump from ${a} to ${b} without missing a beat`)
  else if (a) out.push(`You both have ${a} on repeat`)
  for (const g of m.sharedGenres.slice(0, 2)) out.push(`You both have ${g} as a top genre`)
  if (out.length === 0) out.push(`Your tastes line up ${m.matchPct}%`)
  return out
}
