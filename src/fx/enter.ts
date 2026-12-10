import type { RefObject } from 'react'
import { gsap, isReduced, useGSAP } from './gsap'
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

export function useEnter(scope: RefObject<HTMLElement | null>, deps: unknown[] = []): void {
  useGSAP(() => { if (scope.current) staggerIn(scope.current, { selector: '[data-fx-enter]' }) }, { scope, dependencies: deps })
}
