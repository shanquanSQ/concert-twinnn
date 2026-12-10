// STUB (fx seed): final signatures, no motion. #8 replaces the bodies.
import type { RefObject } from 'react'

export type StaggerOpts = { selector?: string; onlyNew?: boolean; y?: number; duration?: number; stagger?: number; maxTotal?: number }

export function staggerIn(_container: Element, _opts?: StaggerOpts): gsap.core.Tween | null {
  return null
}

export function useEnter(_scope: RefObject<HTMLElement | null>, _deps?: unknown[]): void {}
