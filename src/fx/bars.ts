import { gsap, isReduced } from './gsap'
import { countTo } from './count'
import { backstop, entrance } from './kit'
import { D, E } from './tokens'

// Last settled value per bar / label; a missing entry means "first draw" (from 0).
const settled = new WeakMap<Element, number>()
const counting = new WeakMap<Element, { tween: gsap.core.Tween; from: number; to: number }>()

export function readV(el: Element): number {
  const raw = (el as HTMLElement).style?.getPropertyValue('--v') || getComputedStyle(el).getPropertyValue('--v')
  const v = parseFloat(raw)
  return Number.isFinite(v) ? v : 0
}

// GSAP must not decompose a computed negative scaleX (it would read it as rotation 180 + scaleY -1),
// so every bar tween states all the 2D components explicitly.
export const flat = (scaleX: number): gsap.TweenVars => ({ scaleX, scaleY: 1, rotation: 0, skewX: 0, x: 0, y: 0 })

function liveBar(el: HTMLElement): number | undefined {
  return el.style.transform ? Number(gsap.getProperty(el, 'scaleX')) : settled.get(el)
}

function liveNum(el: Element): number | undefined {
  const c = counting.get(el)
  if (c && c.tween.isActive()) return c.from + (c.to - c.from) * c.tween.ratio
  return settled.get(el)
}

export function morphBars(container: Element): gsap.core.Timeline {
  const bars = Array.from(container.querySelectorAll<HTMLElement>('[data-fx-bar]'))
  const nums = Array.from(container.querySelectorAll<HTMLElement>('[data-fx-num]'))
  const tl = gsap.timeline()
  if (!bars.length && !nums.length) return tl

  const barFrom = bars.map(liveBar)
  const numFrom = nums.map(liveNum)
  const first = barFrom.every((v) => v === undefined) && numFrom.every((v) => v === undefined)
  gsap.killTweensOf(bars)
  nums.forEach((el) => counting.get(el)?.tween.kill())

  const targets = bars.map(readV)
  const numTargets = nums.map((el) => Number(el.getAttribute('data-fx-num')) || 0)

  if (isReduced() || document.hidden) {
    gsap.set(bars, { clearProps: 'transform' })
    bars.forEach((el, i) => settled.set(el, targets[i]))
    nums.forEach((el, i) => { countTo(el, numTargets[i]); settled.set(el, numTargets[i]) })
    if (!first && !document.hidden) {
      tl.fromTo(container, { opacity: 0.5 }, { opacity: 1, duration: 0.2, ease: E.none, clearProps: 'opacity' })
    }
    return tl
  }

  const start = first ? 0.15 : 0
  const duration = first ? 0.7 : D.morph
  const ease = first ? E.expo : E.inOut
  const each = first ? 0.025 : 0.02

  bars.forEach((el, i) => {
    tl.fromTo(el, flat(barFrom[i] ?? 0), {
      scaleX: targets[i], duration, ease, clearProps: 'transform',
      onComplete: () => { settled.set(el, targets[i]) },
    }, start + i * each)
  })
  // React's rendered text tells us whether positives carry a "+".
  const signed = nums.some((el) => (el.textContent ?? '').trim().startsWith('+'))
  nums.forEach((el, i) => {
    const from = numFrom[i] ?? 0
    const to = numTargets[i]
    const tween = countTo(el, to, { from, duration, ease, format: (n) => (signed && n > 0 ? `+${n}` : String(n)) })
    counting.set(el, { tween, from, to })
    const write = tween.eventCallback('onComplete')
    tween.eventCallback('onComplete', () => { write?.(); settled.set(el, to); counting.delete(el) })
    tl.add(tween, start + i * each)
  })
  return backstop(entrance(tl))
}
