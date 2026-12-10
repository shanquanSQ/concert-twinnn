import './css/reveal.css'
import { gsap, isReduced } from './gsap'
import { countTo } from './count'
import { flat, readV } from './bars'
import { backstop, clearEls, entrance, part } from './kit'
import { pop } from './micro'
import { flash, popSticker } from './moves'
import { D, E, S, SLANT } from './tokens'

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
  // MX-08: rows #n..#2 cut in 0.14 apart from 0.12, #1 slams after a beat, the wildcard lands 0.53 later and flips
  // 0.2 after that; `settle` is when the profile panel is uncovered, 0.3 before the end.
  const n = Math.max(0, nTwins)
  const rows = Array.from({ length: n }, (_, i) => round(0.12 + i * 0.14 + (i === n - 1 && n > 1 ? 0.24 : 0)))
  const top = n ? rows[n - 1] : 0
  const wild = hasOpposite ? round(top + 0.53) : null
  const flip = wild === null ? null : round(wild + 0.2)
  const settle = round(flip === null ? top + 0.6 : flip + 0.35)
  return { rows, wild, flip, settle, total: round(settle + 0.3) }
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
  // MX-09: the card's flash layer fires once in the wild colour as it turns edge-on.
  const card = flipInner.closest<HTMLElement>('[data-fx-match]') ?? flipInner.parentElement
  if (card && part(card, 'flash')) tl.add(flash(card, 'wild'), duration / 2 - 0.05)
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
  // Two tweened parts per row (redaction wipe, name slide); the glyph-to-avatar swap is one cut, which keeps the
  // chart slam's repaints down (six rows unlock within a second).
  tl.fromTo(redact, { autoAlpha: 1, scaleX: 1, transformOrigin: '100% 50%' }, { scaleX: 0, duration: 0.3, ease: E.inOut }, 0)
  if (glyph) tl.fromTo(glyph, { autoAlpha: 1 }, { autoAlpha: 0, duration: 0, immediateRender: true }, 0.36)
  if (avatar) tl.fromTo(avatar, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0, immediateRender: true }, 0.36)
  if (name) tl.fromTo(name, { autoAlpha: 0, x: -4 }, { autoAlpha: 1, x: 0, duration: D.base, ease: E.out }, 0.36)
  tl.set([redact, name, glyph, avatar].filter(Boolean), { clearProps: 'transform,opacity,visibility' })
  return tl
}

type Running = { tl: gsap.core.Timeline; stop: () => void }
const running = new WeakMap<HTMLElement, Running>()

// The landing slam shared by MX-02 items and short mode.
const SLAM_FROM = { autoAlpha: 0, y: 28, rotation: -2.5, scale: 1.04 }
const SLAM_TO = { autoAlpha: 1, y: 0, rotation: 0, scale: 1, duration: D.slam, ease: E.slam }

export function revealMatches(container: HTMLElement, opts: RevealOpts): gsap.core.Timeline {
  const { key, onDone } = opts
  running.get(container)?.stop()

  const q = <T extends HTMLElement = HTMLElement>(sel: string) => container.querySelector<T>(sel)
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
    clearEls(touched)
    touched.forEach((el) => el.removeAttribute('data-fx-tone'))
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
    // 0.45 s: one staggered slam with the final numbers already written.
    const domTwins = [...twins].reverse()
    const items = at([head, ...domTwins, wildLabel, opposite])
    const each = items.length > 1 ? Math.min(S.slam, (0.45 - D.slam) / (items.length - 1)) : 0
    if (items.length) tl.fromTo(items, SLAM_FROM, { ...SLAM_TO, stagger: each }, 0)
    const meters = at(Array.from(container.querySelectorAll<HTMLElement>('[data-fx-part="meter"]')))
    meters.forEach((m) => tl.fromTo(m, flat(0), { scaleX: readV(m), duration: 0.4, ease: E.out }, 0.05))
    if (panel) tl.fromTo(at([panel]), { autoAlpha: 0 }, { autoAlpha: 1, duration: D.base, ease: E.out }, 0.2)
  } else {
    buildFull()
  }

  function buildFull() {
    const sch = revealSchedule(twins.length, !!opposite)
    const n = twins.length

    if (head) {
      const slab = part(head, 'slab')
      const heading = part(head, 'heading') ?? head.querySelector<HTMLElement>('h2, h3') ?? head
      if (slab) tl.fromTo(at([slab]), { scaleX: 0, transformOrigin: '0% 50%' }, { scaleX: 1, duration: 0.18, ease: E.snap }, 0)
      tl.fromTo(at([heading]), { autoAlpha: 0, x: -16 }, { autoAlpha: 1, x: 0, duration: 0.18, ease: E.cut }, 0)
    }

    twins.forEach((row, i) => {
      const t = sch.rows[i]
      const top = i === n - 1
      const countDur = top ? 0.7 : 0.5
      const rank = part(row, 'rank')
      if (top) {
        tl.fromTo(at([row]), { autoAlpha: 0, scale: 1.12, y: -10 }, { autoAlpha: 1, scale: 1, y: 0, duration: D.slam, ease: E.slam }, t)
        tl.add(track(flash(row, 'twin')), t + 0.06)
        tl.to(row, { keyframes: [3, -3, 3, -3, 0].map((x) => ({ x, duration: 0.024 })), ease: E.none }, t + 0.1)
        const sticker = part(row, 'sticker')
        if (sticker) popSticker(tl, at([sticker])[0], t + 0.12)
      } else {
        tl.fromTo(at([row]), { autoAlpha: 0, x: 64, skewX: SLANT }, { autoAlpha: 1, x: 0, skewX: 0, duration: 0.26, ease: E.cut }, t)
      }
      if (rank) tl.fromTo(at([rank]), { scale: 1.8 }, { scale: 1, duration: D.slam, ease: E.slam }, t + 0.02)
      const pct = part(row, 'pct')
      if (pct) tl.add(countTo(pct, target(pct), { duration: countDur }), t + 0.06)
      const meter = part(row, 'meter')
      if (meter) tl.fromTo(at([meter]), flat(0), { scaleX: readV(meter), duration: top ? countDur : 0.4, ease: E.out }, t + 0.06)
      if (part(row, 'redact')) tl.add(track(unlockProfile(row)), t + 0.14)
      if (top) {
        const glow = part(row, 'glow')
        if (glow) {
          const rest = parseFloat(getComputedStyle(glow).opacity) || 0
          tl.fromTo(at([glow]), { opacity: 0 }, { opacity: 1, duration: 0.3, ease: E.out }, t)
          tl.to(glow, { opacity: rest, duration: 0.5, ease: E.inOut }, t + 0.3)
        }
        if (pct) tl.add(track(pop(pct)), t + 0.06 + countDur)
      }
    })

    if (opposite && sch.wild !== null && sch.flip !== null) {
      if (wildLabel) {
        tl.fromTo(at([wildLabel]), { autoAlpha: 0, x: -16, skewX: SLANT }, { autoAlpha: 1, x: 0, skewX: 0, duration: D.cut, ease: E.cut }, sch.wild)
      }
      tl.fromTo(at([opposite]), { autoAlpha: 0, y: 20, rotation: 3 }, { autoAlpha: 1, y: 0, rotation: 0, duration: D.slam, ease: E.slam }, sch.wild)
      const inner = part(opposite, 'flip')
      if (inner) tl.add(track(flipCard(inner, { duration: D.hero })), sch.flip)
      else tl.add(track(flash(opposite, 'wild')), sch.flip + D.hero / 2 - 0.05)
      const mid = sch.flip + D.hero / 2
      const pct = part(opposite, 'pct')
      // The audio opposite's percent plummets from 100 as the card turns edge-on.
      if (pct) tl.add(countTo(pct, target(pct), { from: 100, duration: 0.45 }), mid)
      const meter = part(opposite, 'meter')
      if (meter) tl.fromTo(at([meter]), flat(1), { scaleX: readV(meter), duration: 0.45, ease: E.out }, mid)
      // Unlocks behind the cover from the start of the flip, so it is done by the panel's 0.3 s.
      if (part(opposite, 'redact')) tl.add(track(unlockProfile(opposite)), sch.flip)
    }

    if (panel) {
      const cover = part(panel, 'cover-slab')
      if (cover) {
        tl.fromTo(at([cover]), { autoAlpha: 1, scaleX: 1, transformOrigin: '100% 50%' }, { scaleX: 0, duration: 0.3, ease: E.snap }, sch.settle)
      } else {
        tl.fromTo(at([panel]), { autoAlpha: 0, x: 32 }, { autoAlpha: 1, x: 0, duration: 0.3, ease: E.out }, sch.settle)
      }
    }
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
    // A popup opened mid-slam lands it on its final state (nothing animates under the popup).
    backstop(entrance(tl))
    window.addEventListener('pointerdown', onSkip, skipOpts)
    window.addEventListener('keydown', onSkip, skipOpts)
  }
  return tl
}

const target = (el: Element) => Number(el.getAttribute('data-fx-num')) || 0
const writeFinal = (el: Element) => { countTo(el, target(el), { from: target(el), duration: 0 }) }
