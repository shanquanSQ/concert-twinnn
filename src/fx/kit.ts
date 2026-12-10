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
  return a
}

// Rest rotation from CSS (stickers sit tilted); tweens land on it so clearing the inline style does not jump.
export const restRotation = (el: Element): number => Number(gsap.getProperty(el, 'rotation')) || 0
