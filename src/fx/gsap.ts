import { gsap } from 'gsap'               // never 'gsap/all' or 'gsap/dist/gsap' (would duplicate the core)
import { useGSAP } from '@gsap/react'
import { D, E } from './tokens'

let reduced = false
let override: boolean | null = null
let started = false

export function setupGsap(): void {
  if (started) return
  started = true
  gsap.registerPlugin(useGSAP)
  gsap.defaults({ duration: D.base, ease: E.out, overwrite: 'auto' })
  gsap.config({ nullTargetWarn: import.meta.env.DEV })
  // Exactly one of the two queries always matches, so the callback re-runs on every OS-level change.
  gsap.matchMedia().add(
    { reduce: '(prefers-reduced-motion: reduce)', full: '(prefers-reduced-motion: no-preference)' },
    (ctx) => { reduced = !!ctx.conditions?.reduce; syncAttr() },
  )
  const q = new URLSearchParams(location.search).get('motion')
  if (q === 'reduce' || q === 'full') override = q === 'reduce'
  syncAttr()
}
export const isReduced = (): boolean => override ?? reduced
export const setMotionOverride = (m: 'reduce' | 'full' | null): void => {
  override = m === null ? null : m === 'reduce'
  syncAttr()
}
// CSS loops (.fx-eq, .fx-marquee) pause on :root[data-motion="reduce"], which also covers ?motion=reduce.
const syncAttr = () => document.documentElement.setAttribute('data-motion', isReduced() ? 'reduce' : 'full')
export { gsap, useGSAP }
