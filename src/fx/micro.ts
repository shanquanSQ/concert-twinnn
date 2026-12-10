import { gsap, isReduced } from './gsap'
import { backstop } from './kit'
import { D, DIST, E, SCALE } from './tokens'

export type ButtonState = 'idle' | 'loading' | 'success' | 'error'

const noop = (): gsap.core.Tween => gsap.to({}, { duration: 0 })
const finalize = <T extends gsap.core.Animation>(a: T): T => (document.hidden ? (a.progress(1), a) : backstop(a))

// Clear the inline transform only once nothing else (hover lift, another press) still holds it off rest.
export function settle(el: Element): void {
  const g = gsap.getProperty(el) as (p: string) => number
  if (!g('x') && !g('y') && g('scale') === 1 && !g('rotation') && !gsap.isTweening(el)) gsap.set(el, { clearProps: 'transform' })
}

// ---- delegated press / hover (FX-01, FX-02) --------------------------------

const PRESS = '[data-fx~="press"]'
let pressed: HTMLElement | null = null

function pressable(t: EventTarget | null): HTMLElement | null {
  const el = t instanceof Element ? t.closest<HTMLElement>(PRESS) : null
  if (!el || el.hasAttribute('disabled') || el.getAttribute('aria-disabled') === 'true' || el.hasAttribute('data-busy')) return null
  return el
}

function down(el: HTMLElement | null): void {
  if (!el || isReduced()) return
  pressed = el
  gsap.to(el, { scale: el.offsetWidth > 240 ? SCALE.pressLg : SCALE.press, x: 2, duration: D.press, ease: 'power2.out' })
}

function up(): void {
  const el = pressed
  if (!el) return
  pressed = null
  gsap.to(el, { scale: 1, x: 0, duration: D.slam, ease: E.slam, onComplete: () => settle(el) })
}

function hover(e: PointerEvent, on: boolean): void {
  if (e.pointerType !== 'mouse' || isReduced()) return
  const el = e.target instanceof Element ? e.target.closest<HTMLElement>('[data-fx~="lift"], [data-fx~="press"]') : null
  if (!el || (e.relatedTarget instanceof Node && el.contains(e.relatedTarget))) return
  const nudge = el.querySelector('[data-fx-part="nudge"]')
  const vars = { duration: on ? D.fast : 0.2, ease: E.out }
  if (el.matches('[data-fx~="lift"]')) {
    gsap.to(el, { ...vars, y: on ? -3 : 0, rotation: on ? -0.6 : 0, onComplete: on ? undefined : () => settle(el) })
    // The hard offset block: CSS keeps it hidden behind the card at rest.
    const offset = el.querySelector('[data-fx-part="offset"]')
    if (offset) {
      gsap.to(offset, on ? { ...vars, autoAlpha: 1, x: 6, y: 6 }
        : { ...vars, x: 0, y: 0, autoAlpha: 0, onComplete: () => { gsap.set(offset, { clearProps: 'transform,opacity,visibility' }) } })
    }
  }
  if (nudge) gsap.to(nudge, { ...vars, x: on ? 3 : 0, onComplete: on ? undefined : () => settle(nudge) })
  if (!on && el === pressed) up()
}

let installed: (() => void) | null = null

export function installMicro(): void {
  if (installed) return
  const onDown = (e: PointerEvent) => { if (e.button === 0) down(pressable(e.target)) }
  const onKeyDown = (e: KeyboardEvent) => { if (!e.repeat && (e.key === 'Enter' || e.key === ' ')) down(pressable(e.target)) }
  const onOver = (e: PointerEvent) => hover(e, true)
  const onOut = (e: PointerEvent) => hover(e, false)
  const opts = { capture: true, passive: true }
  const on: [string, (e: never) => void][] = [
    ['pointerdown', onDown], ['pointerup', up], ['pointercancel', up], ['keydown', onKeyDown],
    ['keyup', up], ['pointerover', onOver], ['pointerout', onOut],
  ]
  const each = (f: 'addEventListener' | 'removeEventListener') => on.forEach(([t, h]) => document[f](t, h as EventListener, opts))
  each('addEventListener')
  installed = () => { each('removeEventListener'); installed = null }
}

if (import.meta.hot) import.meta.hot.dispose(() => installed?.())

// ---- async button states (FX-03) ------------------------------------------

const visible = (el: HTMLElement | null): el is HTMLElement =>
  !!el && Number(gsap.getProperty(el, 'opacity')) > 0 && getComputedStyle(el).visibility !== 'hidden'

const states = new WeakMap<HTMLElement, { state: ButtonState; tl: gsap.core.Timeline }>()

export function setButtonState(btn: HTMLElement, state: ButtonState): gsap.core.Timeline {
  const prev = states.get(btn)
  if ((prev?.state ?? 'idle') === state) return gsap.timeline()
  prev?.tl.kill()
  const part = (p: string) => btn.querySelector<HTMLElement>(`[data-fx-part="${p}"]`)
  const label = part('label')
  const spinner = part('spinner')
  const check = part('check')
  const rm = isReduced()
  const tl = gsap.timeline()
  const out = (el: HTMLElement | null, vars: gsap.TweenVars = {}) =>
    el && tl.to(el, rm ? { autoAlpha: 0, duration: 0.1, ease: E.none } : { autoAlpha: 0, duration: D.fast, ease: E.in, ...vars })
  const inn = (el: HTMLElement | null, from: gsap.TweenVars, to: gsap.TweenVars) =>
    el && (rm
      ? tl.fromTo(el, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.1, ease: E.none })
      : tl.fromTo(el, { autoAlpha: 0, ...from }, { autoAlpha: 1, ...to }))

  if (state === 'loading') {
    btn.setAttribute('data-busy', '')
    out(label, { y: -DIST.xs })
    inn(spinner, { scale: 0.6 }, { scale: 1, duration: D.fast, ease: E.out })
  } else if (state === 'success') {
    btn.setAttribute('data-busy', '')
    if (visible(label)) out(label, { y: -DIST.xs })
    if (visible(spinner)) out(spinner, { scale: 0.6, duration: 0.1 })
    inn(check, { scale: 0.4 }, { scale: 1, duration: 0.3, ease: E.pop })
  } else {
    const leaving = [check, spinner].filter(visible)
    if (leaving.length) tl.to(leaving, { autoAlpha: 0, duration: rm ? 0.1 : D.fast, ease: rm ? E.none : E.in })
    if (!visible(label)) inn(label, { y: DIST.xs }, { y: 0, duration: 0.2, ease: E.out })
    tl.set([label, spinner, check].filter(Boolean), { clearProps: 'transform,opacity,visibility' })
    tl.call(() => btn.removeAttribute('data-busy'))
    if (state === 'error') tl.add(shake(btn), 0)
  }
  states.set(btn, { state, tl })
  return finalize(tl)
}

export async function runWithButton<T>(
  btn: HTMLElement,
  action: () => Promise<T>,
  opts: { spinnerDelay?: number; successHold?: number } = {},
): Promise<T> {
  const { spinnerDelay = 0.12, successHold = 0.35 } = opts
  btn.setAttribute('data-busy', '')
  const spin = gsap.delayedCall(spinnerDelay, () => { setButtonState(btn, 'loading') })
  try {
    const value = await action()
    spin.kill()
    await setButtonState(btn, 'success').then(() => backstop(gsap.to({}, { duration: successHold })))
    setButtonState(btn, 'idle')
    return value
  } catch (err) {
    spin.kill()
    setButtonState(btn, 'error')
    throw err
  }
}

// ---- small one-shots (FX-07, FX-08, FX-09) --------------------------------

export function pop(el: Element, scale: number = SCALE.pop): gsap.core.Tween {
  if (isReduced() || document.hidden) return noop()
  return gsap.to(el, {
    keyframes: [{ scale, duration: 0.1, ease: 'power2.out' }, { scale: 1, duration: 0.25, ease: E.pop }],
    onComplete: () => settle(el),
  })
}

export function shake(el: Element): gsap.core.Tween {
  if (document.hidden) return noop()
  if (isReduced()) {
    return gsap.to(el, {
      keyframes: [{ opacity: 0.5, duration: 0.1 }, { opacity: 1, duration: 0.1 }],
      ease: E.none,
      onComplete: () => { gsap.set(el, { clearProps: 'opacity' }) },
    })
  }
  return gsap.to(el, {
    keyframes: [-6, 5, -3, 2, 0].map((x, i) => ({ x, duration: [0.06, 0.08, 0.08, 0.07, 0.07][i] })),
    ease: E.none,
    onComplete: () => settle(el),
  })
}

export function show(el: Element, opts: { y?: number; duration?: number } = {}): gsap.core.Tween {
  const { y = DIST.sm, duration = D.base } = opts
  const done = { clearProps: 'transform,opacity,visibility' }
  return finalize(isReduced()
    ? gsap.fromTo(el, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.15, ease: E.none, ...done })
    : gsap.fromTo(el, { autoAlpha: 0, y }, { autoAlpha: 1, y: 0, duration, ease: E.out, ...done }))
}

export function hide(el: Element, opts: { y?: number } = {}): gsap.core.Tween {
  const { y = DIST.xs } = opts
  return finalize(isReduced()
    ? gsap.to(el, { autoAlpha: 0, duration: 0.15, ease: E.none })
    : gsap.to(el, { autoAlpha: 0, y, duration: D.fast, ease: E.in }))
}

export function slideTo(indicator: HTMLElement, target: HTMLElement, axis: 'x' | 'y' = 'y'): gsap.core.Tween {
  const to = axis === 'y' ? target.offsetTop : target.offsetLeft
  return finalize(gsap.to(indicator, { [axis]: to, duration: isReduced() ? 0 : D.base, ease: E.out }))
}
