export type Vec = number[]

export const DIMS = [
  'alt_rock', 'indie_psych', 'soul_rnb', 'pop', 'hip_hop', 'jazz', 'electronic', 'anime_jpop', 'folk_acoustic', 'classical',
  'energy', 'danceability', 'valence', 'acousticness', 'instrumentalness', 'mainstream',
] as const

export const GENRE_DIMS = 10

export const DIM_LABELS: Record<(typeof DIMS)[number], string> = {
  alt_rock: 'Alt rock',
  indie_psych: 'Indie / psych',
  soul_rnb: 'Soul / R&B',
  pop: 'Pop',
  hip_hop: 'Hip-hop',
  jazz: 'Jazz',
  electronic: 'Electronic',
  anime_jpop: 'Anime / J-pop',
  folk_acoustic: 'Folk',
  classical: 'Classical',
  energy: 'Energy',
  danceability: 'Danceability',
  valence: 'Valence',
  acousticness: 'Acousticness',
  instrumentalness: 'Instrumentalness',
  mainstream: 'Mainstream',
}

export function normalize(v: Vec): Vec {
  const len = Math.hypot(...v)
  return len === 0 ? v.slice() : v.map((x) => x / len)
}

// Weighted sum of artist vectors, L2-normalised. Weights for a top-5 list are 5,4,3,2,1.
export function tasteVector(artistVectors: Vec[], weights: number[]): Vec {
  const sum = new Array<number>(DIMS.length).fill(0)
  artistVectors.forEach((v, i) => v.forEach((x, d) => (sum[d] += x * (weights[i] ?? 0))))
  return normalize(sum)
}

export function topGenres(v: Vec): string[] {
  return DIMS.slice(0, GENRE_DIMS)
    .map((key, i) => ({ key, value: v[i] }))
    .sort((a, b) => b.value - a.value || a.key.localeCompare(b.key))
    .slice(0, 3)
    .map((d) => DIM_LABELS[d.key])
}

export function cosine(a: Vec, b: Vec): number {
  let dot = 0
  for (let i = 0; i < a.length; i++) dot += a[i] * b[i]
  const len = Math.hypot(...a) * Math.hypot(...b)
  return len === 0 ? 0 : dot / len
}

export const matchPct = (cos: number): number => Math.round(50 * (1 + cos))
