import { useEffect, useState, type RefObject } from 'react'
import { gsap, isReduced, useGSAP } from './gsap'
import { backstop, entrance } from './kit'
import { heroIntro, slashIn } from './moves'
import { D, DIST, E, S } from './tokens'

export type StaggerOpts = { selector?: string; onlyNew?: boolean; y?: number; duration?: number; stagger?: number; maxTotal?: number }

export function staggerIn(container: Element, o: StaggerOpts = {}): gsap.core.Tween | null {
  const { selector = '[data-fx-item]', onlyNew = true, y = DIST.md, duration = D.slow, maxTotal = 0.3 } = o
  let els = Array.from(container.querySelectorAll<HTMLElement>(selector))
  if (onlyNew) els = els.filter((el) => !el.hasAttribute('data-fx-seen') && !gsap.isTweening(el))
  if (!els.length) return null
  // Marked on completion, never at start: StrictMode reverts the first run before it completes.
  const mark = () => els.forEach((el) => el.setAttribute('data-fx-seen', ''))
  if (document.hidden) { mark(); return null }
  const each = els.length > 1 ? Math.min(o.stagger ?? S.base, maxTotal / (els.length - 1)) : 0
  return isReduced()
    ? gsap.fromTo(els, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.15, ease: E.none, clearProps: 'opacity,visibility', onComplete: mark })
    : gsap.fromTo(els, { autoAlpha: 0, y }, { autoAlpha: 1, y: 0, duration, ease: E.out, stagger: each,
        clearProps: 'transform,opacity,visibility', onComplete: mark })
}

// ---- one shared IntersectionObserver ------------------------------------------

type Watch = { amount: number; cb: (inView: boolean) => void }
const watching = new Map<Element, Set<Watch>>()
let io: IntersectionObserver | null = null

const hit = (e: IntersectionObserverEntry, amount: number) =>
  e.isIntersecting && (e.intersectionRatio >= amount - 0.001 || (!!e.rootBounds && e.intersectionRect.height >= e.rootBounds.height * amount))

function watch(el: Element, amount: number, cb: (inView: boolean) => void): () => void {
  if (typeof IntersectionObserver === 'undefined') { cb(true); return () => {} }
  io ??= new IntersectionObserver(
    (entries) => entries.forEach((e) => watching.get(e.target)?.forEach((w) => w.cb(hit(e, w.amount)))),
    { threshold: [0, 0.15, 0.25, 0.5, 0.75, 1] },
  )
  const w = { amount, cb }
  const set = watching.get(el) ?? new Set()
  if (!set.size) { watching.set(el, set); io.observe(el) }
  set.add(w)
  return () => {
    if (!set.delete(w) || set.size) return
    watching.delete(el)
    io?.unobserve(el)
    // Nothing pending: drop the observer until the next watch.
    if (!watching.size) { io?.disconnect(); io = null }
  }
}

export function useInView(ref: RefObject<Element | null>, opts: { amount?: number; once?: boolean } = {}): boolean {
  const { amount = 0.15, once = true } = opts
  const [inView, setInView] = useState(false)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    let stop = () => {}
    let done = false
    stop = watch(el, amount, (v) => {
      if (v) { setInView(true); if (once) { done = true; stop() } }
      else if (!once) setInView(false)
    })
    if (done) stop()
    return () => stop()
  }, [ref, amount, once])
  return inView
}

const ENTER_AT = 0.15
const HOLD_MAX = 1.5

// The same test as the observer, for sections already on screen at mount.
function onScreen(el: Element): boolean {
  const r = el.getBoundingClientRect()
  const vis = Math.min(r.bottom, innerHeight) - Math.max(r.top, 0)
  return vis > 0 && (vis >= r.height * ENTER_AT || vis >= innerHeight * ENTER_AT)
}

/**
 * Entrance director: the hero intro (MX-01) first, then the [data-fx-enter] sections already on screen (MX-02),
 * then later sections as they scroll in. A later section keeps its final state until it touches the viewport (so a
 * page that is never scrolled, or a full-page capture, shows everything); from then it is held in its start state
 * (opacity, not visibility, so keyboard focus still reaches it) until it is 15% in view, when it plays. A section
 * left peeking at the edge for HOLD_MAX seconds lands on its final state instead of staying hidden.
 */
export function useEnter(scope: RefObject<HTMLElement | null>, deps: unknown[] = []): void {
  useGSAP((_ctx, contextSafe) => {
    const root = scope.current
    if (!root) return
    const hero = root.matches('[data-fx-hero]') ? root : root.querySelector<HTMLElement>('[data-fx-hero]')
    const fresh = (el: Element) => !el.hasAttribute('data-fx-seen') && !gsap.isTweening(el)
    const sections = Array.from(root.querySelectorAll<HTMLElement>('[data-fx-enter]'))
      .filter((el) => fresh(el) && !(hero && el.contains(hero)))
    const playHero = !!hero && fresh(hero)
    const seen = (el: Element) => () => el.setAttribute('data-fx-seen', '')
    if (document.hidden) {
      sections.forEach((el) => seen(el)())
      if (hero) seen(hero)()
      return
    }

    const now = sections.map((el) => isReduced() || onScreen(el))
    if (playHero) entrance(heroIntro(hero).call(seen(hero)))
    const stops: (() => void)[] = []
    let k = 0
    sections.forEach((el, i) => {
      if (now[i]) { entrance(slashIn(el).call(seen(el))).delay((playHero ? 0.3 : 0) + k++ * 0.1); return }
      let tl: gsap.core.Timeline | null = null
      let stopArm = () => {}
      let stopPlay = () => {}
      // Built lazily (building applies the start state), inside the hook's context so an unmount still reverts it.
      const arm = contextSafe!(() => {
        if (tl) return
        const held = (tl = entrance(slashIn(el).call(seen(el)).pause()))
        setTimeout(() => { if (held.paused() && held.parent) { stopArm(); stopPlay(); held.progress(1) } }, HOLD_MAX * 1000)
      })
      const play = () => {
        stopArm(); stopPlay()
        arm()
        if (tl?.paused()) backstop(tl.play())
      }
      stopArm = watch(el, 0, (v) => { if (v) { stopArm(); arm() } })
      stopPlay = watch(el, ENTER_AT, (v) => { if (v) play() })
      stops.push(() => { stopArm(); stopPlay() })
    })
    return () => stops.forEach((s) => s())
  }, { scope, dependencies: deps })
}
