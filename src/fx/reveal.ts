// STUB (fx seed): final signatures, no motion (revealSchedule is the real formula). #8 replaces the bodies.
import { gsap } from './gsap'

export type RevealMode = 'full' | 'short' | 'none'
export type RevealOpts = { key: string; mode?: RevealMode; onDone?: () => void }

export function revealMatches(_container: HTMLElement, opts: RevealOpts): gsap.core.Timeline {
  Promise.resolve().then(() => opts.onDone?.())
  return gsap.timeline()
}

/** Beat start times in seconds; rows[0] is the lowest rank shown. */
export function revealSchedule(nTwins: number, hasOpposite: boolean):
  { rows: number[]; wild: number | null; flip: number | null; settle: number; total: number } {
  const n = Math.max(0, nTwins)
  const rows = Array.from({ length: n }, (_, i) => 0.25 + i * 0.22 + (i === n - 1 && n > 1 ? 0.12 : 0))
  const top = rows.at(-1) ?? 0.25
  const wild = hasOpposite ? top + 0.9 : null
  const flip = wild === null ? null : wild + 0.35
  const settle = flip === null ? top + 0.7 : flip + 0.75
  return { rows, wild, flip, settle, total: settle + 0.6 }
}

export function flipCard(_flipInner: HTMLElement, _opts?: { duration?: number }): gsap.core.Timeline {
  return gsap.timeline()
}

export function unlockProfile(_row: HTMLElement): gsap.core.Timeline {
  return gsap.timeline()
}

export function resetRevealed(_key?: string): void {}
