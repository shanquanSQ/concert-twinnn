import './css/reveal.css'
import { gsap, isReduced } from './gsap'
import { countTo } from './count'
import { flat, readV } from './bars'
import { pop } from './micro'
import { D, E, S } from './tokens'

export type RevealMode = 'full' | 'short' | 'none'
export type RevealOpts = { key: string; mode?: RevealMode; onDone?: () => void }

// In-memory only: a page load always plays the full reveal.
const seen = new Set<string>()

export function resetRevealed(key?: string): void {
  if (key === undefined) seen.clear()
  else seen.delete(key)
}

export function revealSchedule(nTwins: number, hasOpposite: boolean):
  { rows: number[]; wild: number | null; flip: number | null; settle: number; total: number } {
  const n = Math.max(0, nTwins)
  const rows = Array.from({ length: n }, (_, i) => round(0.25 + i * S.hero + (i === n - 1 && n > 1 ? 0.12 : 0)))
  const top = n ? rows[n - 1] : 0
  const wild = hasOpposite ? round(top + 0.9) : null
  const flip = wild === null ? null : round(wild + 0.35)
  const settle = round(flip === null ? top + 0.7 : flip + 0.75)
  return { rows, wild, flip, settle, total: round(settle + 0.6) }
}

const round = (n: number) => Math.round(n * 1000) / 1000

export function flipCard(flipInner: HTMLElement, opts: { duration?: number } = {}): gsap.core.Timeline {
  const { duration = D.hero } = opts
  const cover = flipInner.querySelector<HTMLElement>('.fx-flip__face--cover')
  const clear = () => {
    gsap.set(flipInner, { clearProps: 'transform' })
    flipInner.style.removeProperty('will-change')
    if (cover) gsap.set(cover, { clearProps: 'opacity,visibility' })
  }
  const tl = gsap.timeline({ onComplete: clear })
  if (isReduced() || document.hidden) return tl
  tl.fromTo(flipInner, { rotationY: -180, willChange: 'transform' }, { rotationY: 0, duration, ease: E.inOut }, 0)
  if (cover) {
    // Edge-on is exactly the time midpoint (symmetric ease); the cover also hides there in case backface culling fails.
    tl.fromTo(cover, { autoAlpha: 1 }, { autoAlpha: 1, duration: duration / 2, ease: E.none }, 0)
    tl.set(cover, { autoAlpha: 0 }, duration / 2)
  }
  return tl
}

export function unlockProfile(row: HTMLElement): gsap.core.Timeline {
  const tl = gsap.timeline()
  const part = (p: string) => row.querySelector<HTMLElement>(`[data-fx-part="${p}"]`)
  const redact = part('redact')
  if (!redact || isReduced() || document.hidden) return tl
  const name = part('name')
  const glyph = part('glyph')
  const avatar = part('avatar')
  // The screen's CSS hides redact and glyph at rest (unlocked); fx shows them only for the unlock.
  tl.fromTo(redact, { autoAlpha: 1, scaleX: 1, transformOrigin: '100% 50%' }, { scaleX: 0, duration: 0.3, ease: E.inOut }, 0)
  if (name) tl.fromTo(name, { autoAlpha: 0, x: -4 }, { autoAlpha: 1, x: 0, duration: D.base, ease: E.out }, 0.36)
  if (glyph) tl.fromTo(glyph, { autoAlpha: 1, scale: 1 }, { autoAlpha: 0, scale: 0.8, duration: 0.16, ease: E.in }, 0.36)
  if (avatar) tl.fromTo(avatar, { autoAlpha: 0, scale: 0.8 }, { autoAlpha: 1, scale: 1, duration: D.base, ease: E.pop }, 0.44)
  tl.set([redact, name, glyph, avatar].filter(Boolean), { clearProps: 'transform,opacity,visibility' })
  return tl
}

type Running = { tl: gsap.core.Timeline; stop: () => void }
const running = new WeakMap<HTMLElement, Running>()
const CLEAR = 'transform,opacity,visibility'

export function revealMatches(container: HTMLElement, opts: RevealOpts): gsap.core.Timeline {
  const { key, onDone } = opts
  running.get(container)?.stop()

  const q = <T extends HTMLElement = HTMLElement>(sel: string) => container.querySelector<T>(sel)
  const rail = q('[data-fx-part="rail"]')
  const head = q('[data-fx-part="rail-head"]')
  const panel = q('[data-fx-part="panel"]')
  const wildLabel = q('[data-fx-part="wild-label"]')
  const opposite = q('[data-fx-match="opposite"]')
  // DOM order is rank 1..n; the countdown plays n..1.
  const twins = Array.from(container.querySelectorAll<HTMLElement>('[data-fx-match="twin"]'))
    .sort((a, b) => Number(b.dataset.rank) - Number(a.dataset.rank))
  const pcts = Array.from(container.querySelectorAll<HTMLElement>('[data-fx-part="pct"]'))

  let mode: RevealMode = opts.mode ?? (!twins.length && !opposite ? 'none' : seen.has(key) ? 'short' : 'full')
  const hidden = document.hidden
  if (hidden && mode === 'full') mode = 'short'

  const touched = new Set<Element>([container])
  let done = false
  let tl: gsap.core.Timeline

  const clear = () => {
    done = true
    removeSkip()
    gsap.set(Array.from(touched), { clearProps: CLEAR })
    touched.forEach((el) => (el as HTMLElement).style?.removeProperty('will-change'))
  }
  const finish = () => {
    if (done) return
    clear()
    pcts.forEach((el) => writeFinal(el))
    seen.add(key)
    running.delete(container)
    onDone?.()
  }

  const onSkip = (e: Event) => {
    if (e instanceof KeyboardEvent && e.repeat) return
    if (!container.isConnected || !tl.isActive()) { removeSkip(); return }
    removeSkip()
    tl.tweenTo(tl.duration(), { duration: 0.3, ease: 'power2.out', onComplete: finish })
  }
  const skipOpts = { capture: true, passive: true }
  const removeSkip = () => {
    window.removeEventListener('pointerdown', onSkip, skipOpts)
    window.removeEventListener('keydown', onSkip, skipOpts)
  }

  tl = gsap.timeline({ onComplete: finish })
  const at = <T extends Element>(els: (T | null | undefined)[]) => {
    const list = els.filter((el): el is T => !!el)
    list.forEach((el) => touched.add(el))
    return list
  }

  if (isReduced()) {
    tl.fromTo(container, { opacity: 0 }, { opacity: 1, duration: 0.2, ease: E.none })
  } else if (mode === 'none') {
    tl.fromTo(container, { autoAlpha: 0, y: 12 }, { autoAlpha: 1, y: 0, duration: D.slow, ease: E.out })
  } else if (mode === 'short') {
    pcts.forEach((el) => writeFinal(el))
    const domTwins = [...twins].reverse()
    const items = at([head, ...domTwins, wildLabel, opposite])
    if (items.length) tl.fromTo(items, { autoAlpha: 0, y: 8 }, { autoAlpha: 1, y: 0, duration: D.base, ease: E.out, stagger: S.tight }, 0)
    const meters = at(Array.from(container.querySelectorAll<HTMLElement>('[data-fx-part="meter"]')))
    meters.forEach((m) => tl.fromTo(m, flat(0), { scaleX: readV(m), duration: 0.4, ease: E.out }, 0))
    if (panel) tl.fromTo(at([panel]), { autoAlpha: 0 }, { autoAlpha: 1, duration: D.base, ease: E.out }, 0.1)
  } else {
    buildFull()
  }

  function buildFull() {
    const sch = revealSchedule(twins.length, !!opposite)
    const n = twins.length

    // Centre-stage without Flip: the rail sits in its final cell; one layout read, then one x tween home.
    if (rail) {
      const c = container.getBoundingClientRect()
      const r = rail.getBoundingClientRect()
      const dx = Math.round(c.left + (c.width - r.width) / 2 - r.left)
      if (Math.abs(dx) > 2) {
        tl.fromTo(at([rail]), { x: dx, willChange: 'transform' }, { x: 0, duration: 0.55, ease: E.inOut }, sch.settle)
      }
    }
    if (head) tl.fromTo(at([head]), { autoAlpha: 0, y: 8 }, { autoAlpha: 1, y: 0, duration: 0.35, ease: E.out }, 0)

    twins.forEach((row, i) => {
      const t = sch.rows[i]
      const top = i === n - 1
      const countDur = top ? 0.9 : D.count
      tl.fromTo(at([row]), { autoAlpha: 0, y: top ? 24 : 16 },
        { autoAlpha: 1, y: 0, duration: top ? 0.5 : D.slow, ease: top ? E.expo : E.out }, t)
      const pct = row.querySelector<HTMLElement>('[data-fx-part="pct"]')
      if (pct) tl.add(countTo(pct, target(pct), { duration: countDur }), t + 0.06)
      const meter = row.querySelector<HTMLElement>('[data-fx-part="meter"]')
      if (meter) tl.fromTo(at([meter]), flat(0), { scaleX: readV(meter), duration: countDur, ease: E.out }, t + 0.06)
      if (row.querySelector('[data-fx-part="redact"]')) tl.add(track(unlockProfile(row)), t + 0.14)
      if (top) {
        const glow = row.querySelector<HTMLElement>('[data-fx-part="glow"]')
        if (glow) {
          const rest = parseFloat(getComputedStyle(glow).opacity) || 0
          tl.fromTo(at([glow]), { opacity: 0 }, { opacity: 1, duration: 0.3, ease: E.out }, t)
          tl.to(glow, { opacity: rest, duration: 0.6, ease: E.inOut }, t + 0.3)
        }
        if (pct) tl.add(track(pop(pct)), t + 0.06 + countDur)
      }
    })

    if (opposite && sch.wild !== null && sch.flip !== null) {
      if (wildLabel) tl.fromTo(at([wildLabel]), { autoAlpha: 0 }, { autoAlpha: 1, duration: D.base, ease: E.out }, sch.wild)
      tl.fromTo(at([opposite]), { autoAlpha: 0, y: 16 }, { autoAlpha: 1, y: 0, duration: 0.3, ease: E.out }, sch.wild)
      const inner = opposite.querySelector<HTMLElement>('[data-fx-part="flip"]')
      if (inner) tl.add(track(flipCard(inner, { duration: D.hero })), sch.flip)
      const mid = sch.flip + D.hero / 2
      const pct = opposite.querySelector<HTMLElement>('[data-fx-part="pct"]')
      // The audio opposite's percent plummets from 100 as the card turns edge-on.
      if (pct) tl.add(countTo(pct, target(pct), { from: 100, duration: 0.55 }), mid)
      const meter = opposite.querySelector<HTMLElement>('[data-fx-part="meter"]')
      if (meter) tl.fromTo(at([meter]), flat(1), { scaleX: readV(meter), duration: 0.55, ease: E.out }, mid)
      if (opposite.querySelector('[data-fx-part="redact"]')) tl.add(track(unlockProfile(opposite)), mid)
    }

    if (panel) tl.fromTo(at([panel]), { autoAlpha: 0, x: 32 }, { autoAlpha: 1, x: 0, duration: 0.45, ease: E.out }, sch.settle + 0.15)
    tl.set({}, {}, sch.total)
  }

  // Nested timelines touch parts we did not list; record them so finish() can clear them too.
  function track<T extends gsap.core.Timeline | gsap.core.Tween>(anim: T): T {
    const tweens = 'getChildren' in anim ? anim.getChildren(true, true, false) as gsap.core.Tween[] : [anim]
    tweens.forEach((t) => t.targets().forEach((el: unknown) => el instanceof Element && touched.add(el)))
    return anim
  }

  running.set(container, { tl, stop: () => { tl.kill(); clear() } })

  if (hidden) tl.progress(1)
  else {
    window.addEventListener('pointerdown', onSkip, skipOpts)
    window.addEventListener('keydown', onSkip, skipOpts)
  }
  return tl
}

const target = (el: Element) => Number(el.getAttribute('data-fx-num')) || 0
const writeFinal = (el: Element) => { countTo(el, target(el), { from: target(el), duration: 0 }) }
