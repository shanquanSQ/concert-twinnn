import type { ReactNode } from 'react'

type Props = { seed: string; size?: number; label?: string; className?: string }

// [background, ink] token pairs. Each motif draws in currentColor over the background.
// Never signal or wild: those mean twin and wildcard everywhere else.
const PAIRS = [
  ['--color-c-rose', '--color-bg'],
  ['--color-c-petrol', '--color-fg'],
  ['--color-c-petrol', '--color-c-mustard'],
  ['--color-c-mustard', '--color-bg'],
  ['--color-c-rose', '--color-c-petrol'],
  ['--color-fg', '--color-bg'],
] as const

function hash(s: string): number {
  let h = 2166136261
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619)
  h ^= h >>> 15
  h = Math.imul(h, 2654435761)
  h ^= h >>> 13
  return h >>> 0
}

const SLANT = -8

const MOTIFS: ((h: number, label: string) => ReactNode)[] = [
  // Concentric rings around an off-centre point.
  (h) => {
    const cx = 25 + (h % 50)
    const cy = 25 + ((h >> 6) % 50)
    return Array.from({ length: 9 }, (_, i) => (
      <circle key={i} cx={cx} cy={cy} r={8 + i * 11} fill="none" stroke="currentColor" strokeWidth={4 + (i % 2) * 2} />
    ))
  },
  // Stripes at the slant angle, widths from the seed.
  (h) => (
    <g transform={`rotate(${SLANT} 50 50)`}>
      {Array.from({ length: 9 }, (_, i) => (
        <rect key={i} x={-30} y={-20 + i * 16} width={160} height={3 + ((h >> (i * 3)) % 9)} fill="currentColor" />
      ))}
    </g>
  ),
  // Halftone dot grid that swells towards one corner.
  (h) => {
    const corner = h % 4
    const dots = []
    for (let y = 0; y < 7; y++)
      for (let x = 0; x < 6; x++) {
        const dx = corner & 1 ? 5 - x : x
        const dy = corner & 2 ? 6 - y : y
        dots.push(<circle key={`${x}-${y}`} cx={9 + x * 16.4} cy={7 + y * 14.3} r={1 + (dx + dy) * 0.62} fill="currentColor" />)
      }
    return dots
  },
  // Field split on the slant, with a disc sitting across the seam.
  (h) => {
    const seam = 35 + (h % 30)
    const r = 16 + ((h >> 5) % 14)
    return (
      <>
        <polygon points={`0,${seam + 7} 100,${seam - 7} 100,100 0,100`} fill="currentColor" />
        <circle cx={30 + ((h >> 9) % 40)} cy={seam} r={r} fill="currentColor" />
        <circle cx={30 + ((h >> 9) % 40)} cy={seam} r={r * 0.28} style={{ fill: 'var(--cover-bg)' }} />
      </>
    )
  },
  // Sunburst wedges from a point near one edge.
  (h) => {
    const ox = h % 2 ? 0 : 100
    const oy = 20 + ((h >> 4) % 60)
    const n = 14
    return Array.from({ length: n }, (_, i) => {
      const a0 = ((i * 2) / (n * 2)) * Math.PI * 2
      const a1 = ((i * 2 + 1) / (n * 2)) * Math.PI * 2
      const p = (a: number) => `${(ox + Math.cos(a) * 160).toFixed(1)},${(oy + Math.sin(a) * 160).toFixed(1)}`
      return <polygon key={i} points={`${ox},${oy} ${p(a0)} ${p(a1)}`} fill="currentColor" />
    })
  },
  // A giant initial, cropped by the sleeve edge.
  (h, label) => (
    <text
      x={h % 2 ? -8 : 108}
      y={122}
      textAnchor={h % 2 ? 'start' : 'end'}
      fontSize={150}
      fill="currentColor"
      style={{ fontFamily: 'var(--font-display)' }}
    >
      {label.trim().charAt(0).toUpperCase() || '#'}
    </text>
  ),
]

/** Deterministic generative "album art" for a seed: 1 of 6 motifs in 1 of 6 token colour pairs. Decorative only. */
export function Cover({ seed, size = 160, label, className }: Props) {
  const h = hash(seed)
  const [bg, ink] = PAIRS[(h >>> 8) % PAIRS.length]
  const motif = MOTIFS[h % MOTIFS.length]
  return (
    <svg
      aria-hidden
      viewBox="0 0 100 100"
      width={size}
      height={size}
      className={className}
      style={{ color: `var(${ink})`, ['--cover-bg' as string]: `var(${bg})`, display: 'block' }}
    >
      <rect width="100" height="100" style={{ fill: 'var(--cover-bg)' }} />
      {motif(h >>> 3, label ?? seed)}
    </svg>
  )
}
