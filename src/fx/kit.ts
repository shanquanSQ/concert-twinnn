import { gsap } from './gsap'

// Everything fx may leave inline mid-effect; cleared on every completion, skip and stop.
export const CLEAR = 'transform,opacity,visibility'

export const part = (root: ParentNode, name: string): HTMLElement | null =>
  root.querySelector<HTMLElement>(`[data-fx-part="${name}"]`)
export const parts = (root: ParentNode, name: string): HTMLElement[] =>
  Array.from(root.querySelectorAll<HTMLElement>(`[data-fx-part="${name}"]`))
export const some = <T>(list: (T | null | undefined)[]): T[] => list.filter((x): x is T => !!x)

export function clearEls(els: Iterable<Element>): void {
  const list = Array.from(els)
  if (!list.length) return
  gsap.set(list, { clearProps: CLEAR })
  list.forEach((el) => (el as HTMLElement).style?.removeProperty('will-change'))
}

export function targetsOf(anim: gsap.core.Animation): Set<Element> {
  const out = new Set<Element>()
  const tweens = anim instanceof gsap.core.Timeline ? anim.getChildren(true, true, false) as gsap.core.Tween[] : [anim as gsap.core.Tween]
  tweens.forEach((t) => t.targets().forEach((el: unknown) => el instanceof Element && out.add(el)))
  return out
}

/** A timeline that clears the inline styles of everything it tweened once it completes. */
export function cleanTimeline(): gsap.core.Timeline {
  const tl: gsap.core.Timeline = gsap.timeline({ onComplete: () => clearEls(targetsOf(tl)) })
  return tl
}

// Hidden tab: jump to the end. Deferred a microtask so a caller can still .call() into the timeline first.
export function finalize<T extends gsap.core.Animation>(a: T): T {
  if (document.hidden) queueMicrotask(() => a.progress(1))
  else backstop(a)
  return a
}

/**
 * Plain-timer safety net: GSAP's ticker runs on requestAnimationFrame, which a headless capture or a starved tab can
 * stall, leaving an effect frozen in its start state (hidden content, 0% counters). Once the animation should be over,
 * jump it to the end. Deferred a microtask so callers can still add a delay or pause it; a paused or killed animation
 * is left alone (call again when it is played).
 */
export function backstop<T extends gsap.core.Animation>(a: T, slack = 0.25): T {
  queueMicrotask(() => {
    if (a.paused() || !a.parent) return
    const left = a.parent === gsap.globalTimeline ? a.endTime() - gsap.globalTimeline.time() : a.totalDuration()
    setTimeout(() => { if (a.parent && a.progress() < 1) a.progress(1) }, (Math.max(0, left) + slack) * 1000)
  })
  return a
}

// Entrances (hero, sections, bar draws, the chart slam) still running; the popup settles them so nothing animates under it.
const entrances = new Set<gsap.core.Animation>()
export function entrance<T extends gsap.core.Animation>(a: T): T {
  entrances.add(a)
  return a
}
export function settleEntrances(): void {
  entrances.forEach((a) => {
    if (a.parent && !a.paused() && a.progress() < 1) a.progress(1)
    if (!a.parent || a.progress() >= 1) entrances.delete(a)
  })
}

// Rest rotation from CSS (stickers sit tilted); tweens land on it so clearing the inline style does not jump.
export const restRotation = (el: Element): number => Number(gsap.getProperty(el, 'rotation')) || 0
