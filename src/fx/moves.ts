import { gsap, isReduced } from './gsap'
import { countTo } from './count'
import { cleanTimeline, finalize, part, parts, restRotation, settleEntrances, some } from './kit'
import { D, E, S } from './tokens'

const fade = (tl: gsap.core.Timeline, el: Element) =>
  tl.fromTo(el, { opacity: 0 }, { opacity: 1, duration: 0.2, ease: E.none })

// ---- MX-01 boot cut ---------------------------------------------------------

/** Shutters rest hidden in CSS (visibility: hidden); fx shows them only to slide them off. Total 0.62 s. */
export function heroIntro(hero: HTMLElement): gsap.core.Timeline {
  const tl = cleanTimeline()
  if (isReduced()) return finalize(fade(tl, hero))
  parts(hero, 'shutter').slice(0, 2).forEach((s, i) => {
    tl.fromTo(s, { autoAlpha: 1, xPercent: 0 }, { xPercent: i ? 110 : -110, duration: D.wipe, ease: E.wipe }, i * 0.06)
  })
  const lines = parts(hero, 'line').slice(0, 3)
  if (lines.length) tl.fromTo(lines, { yPercent: 110 }, { yPercent: 0, duration: 0.32, ease: E.cut, stagger: 0.07 }, 0.1)
  const slab = part(hero, 'slab')
  if (slab) tl.fromTo(slab, { scaleX: 0, transformOrigin: '0% 50%' }, { scaleX: 1, duration: 0.22, ease: E.snap }, 0.3)
  const copy = parts(hero, 'copy').slice(0, 2)
  if (copy.length) tl.fromTo(copy, { x: -12, autoAlpha: 0 }, { x: 0, autoAlpha: 1, duration: D.cut, ease: E.cut }, 0.38)
  const range = part(hero, 'range')
  if (range) tl.fromTo(range, { scaleX: 0, transformOrigin: '0% 50%' }, { scaleX: 1, duration: 0.24, ease: E.snap }, 0.38)
  // Today's markup has none of the parts: give the hero a plain slam so it still enters.
  if (!tl.getChildren().length) tl.fromTo(hero, { autoAlpha: 0, y: 28 }, { autoAlpha: 1, y: 0, duration: D.slam, ease: E.slam })
  return finalize(tl)
}

// ---- MX-02 slash-in ---------------------------------------------------------

// opacity, not autoAlpha: a section waiting to scroll in must stay keyboard-focusable.
const ITEM_FROM = { opacity: 0, y: 28, rotation: -2.5, scale: 1.04 }
const ITEM_TO = { opacity: 1, y: 0, rotation: 0, scale: 1, duration: D.slam, ease: E.slam }

/** Header slab wipe, heading slide, then [data-fx-item]s slam in. 0.6 s or less, 12 elements or fewer. */
export function slashIn(section: HTMLElement): gsap.core.Timeline {
  const tl = cleanTimeline()
  if (isReduced()) return finalize(fade(tl, section))
  const slab = part(section, 'slab')
  const items = Array.from(section.querySelectorAll<HTMLElement>('[data-fx-item]'))
  if (!slab && !items.length) {
    // Section without the new parts: it is its own item (a smaller tilt reads better at full width).
    tl.fromTo(section, { ...ITEM_FROM, rotation: -1, scale: 1.02 }, ITEM_TO)
    return finalize(tl)
  }
  const heading = part(section, 'heading') ?? section.querySelector<HTMLElement>('h2, h3')
  if (slab) tl.fromTo(slab, { scaleX: 0, transformOrigin: '0% 50%' }, { scaleX: 1, duration: 0.18, ease: E.snap }, 0)
  if (heading) tl.fromTo(heading, { x: -16, opacity: 0 }, { x: 0, opacity: 1, duration: 0.18, ease: E.cut }, 0)
  const list = items.slice(0, 12 - some([slab, heading]).length)
  const each = list.length > 1 ? Math.min(S.slam, 0.3 / (list.length - 1)) : 0
  if (list.length) tl.fromTo(list, ITEM_FROM, { ...ITEM_TO, stagger: each }, 0.02)
  return finalize(tl)
}

// ---- MX-04 sweep ------------------------------------------------------------

/** A slanted slab crosses the panel; the caller swaps content at the 'swap' label (0.18 s): sweep(el).call(swap, [], 'swap'). */
export function sweep(panel: HTMLElement): gsap.core.Timeline {
  const tl = cleanTimeline()
  const mid = D.wipe / 2
  if (isReduced()) {
    tl.to(panel, { opacity: 0.4, duration: mid, ease: E.none }).to(panel, { opacity: 1, duration: 0.2, ease: E.none })
  } else {
    const slab = part(panel, 'sweep')
    if (slab) tl.fromTo(slab, { autoAlpha: 1, xPercent: -120 }, { xPercent: 120, duration: D.wipe, ease: E.wipe }, 0)
    else tl.set({}, {}, D.wipe)
  }
  tl.addLabel('swap', mid)
  return finalize(tl)
}

// ---- MX-05 stamp ------------------------------------------------------------

export function stamp(el: HTMLElement): gsap.core.Timeline {
  const tl = cleanTimeline()
  if (isReduced()) return finalize(fade(tl, el))
  tl.fromTo(el, { scale: 1.08, rotation: -3 }, { scale: 1, rotation: 0, duration: 0.22, ease: E.slam }, 0)
  const sticker = part(el, 'sticker')
  if (sticker) popSticker(tl, sticker, 0.05)
  return finalize(tl)
}

// Stickers spin in from 14 degrees before their CSS rest tilt (-20 for the usual -6).
export function popSticker(tl: gsap.core.Timeline, sticker: HTMLElement, at: number): void {
  const rest = restRotation(sticker)
  tl.fromTo(sticker, { scale: 0, rotation: rest - 14 }, { scale: 1, rotation: rest, duration: 0.2, ease: 'back.out(3)' }, at)
}

// ---- duotone flash ----------------------------------------------------------

const fired: number[] = []

/**
 * One flash event: the [data-fx-part="flash"] layer (el itself or its child) steps bone for 0.04 s, then the tone for
 * 0.06 s, then off. Colours come from fx CSS via data-fx-tone. Skipped under reduced motion and past 3 flashes a second.
 */
export function flash(el: HTMLElement, tone: 'twin' | 'wild' = 'twin'): gsap.core.Timeline {
  const tl = cleanTimeline()
  const layer = el.matches('[data-fx-part="flash"]') ? el : part(el, 'flash')
  if (!layer || isReduced() || document.hidden) return tl
  let on = false
  tl.call(() => {
    const now = performance.now()
    while (fired.length && now - fired[0] > 1000) fired.shift()
    if (fired.length >= 3) return
    fired.push(now)
    on = true
    layer.setAttribute('data-fx-tone', 'bone')
    gsap.set(layer, { autoAlpha: 1 })
  }, [], 0)
  tl.call(() => { if (on) layer.setAttribute('data-fx-tone', tone) }, [], 0.04)
  // A target-carrying set, so reveal's track() sees the layer and clears it on skip or stop.
  tl.set(layer, { autoAlpha: 0 }, 0.1)
  tl.call(() => layer.removeAttribute('data-fx-tone'), [], 0.1)
  return tl
}

// ---- MX-06 cut-in banner ----------------------------------------------------

const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms))

/** A slanted band crosses the screen while `work` runs (0.25 s hold at least); resolves or rejects with `work`. */
export function cutIn<T>(text: string, work: Promise<T>): Promise<T> {
  if (document.hidden) return work
  const rm = isReduced()
  const root = document.createElement('div')
  root.className = 'fx-cutin'
  root.setAttribute('aria-hidden', 'true')
  const band = document.createElement('div')
  band.className = 'fx-cutin__band'
  const track = document.createElement('div')
  track.className = 'fx-marquee'
  const run = Array.from({ length: 6 }, () => text).join('  ·  ') + '  ·  '
  for (let i = 0; i < 2; i++) track.appendChild(document.createElement('span')).textContent = run
  band.appendChild(track)
  root.appendChild(band)
  document.body.appendChild(root)

  if (rm) gsap.fromTo(band, { opacity: 0 }, { opacity: 1, duration: 0.2, ease: E.none })
  else gsap.fromTo(band, { xPercent: -110 }, { xPercent: 0, duration: D.cut, ease: E.cut })

  // Plain timers, not the ticker: a stalled ticker must never hold the band (or the caller) up.
  const leave = () => rm ? Promise.resolve() : Promise.race([
    new Promise<void>((r) => { gsap.to(band, { xPercent: 110, duration: 0.18, ease: 'power4.in', onComplete: r }) }),
    wait(400),
  ])
  return Promise.all([work.catch(() => undefined), wait((D.cut + 0.25) * 1000)])
    .then(leave)
    .then(() => { gsap.killTweensOf(band); root.remove(); return work })
}

// ---- MX-07 popup accents ----------------------------------------------------

/**
 * Runs on a [data-fx-popup] root whose entrance is CSS keyframes. At 0.26 s each [data-fx-part="pct"] counts to its
 * data-fx-num: from 0, or falling from 100 inside a [data-fx-tone="wild"] / [data-fx-match="opposite"] field; stickers pop.
 */
export function popupFx(popup: HTMLElement): gsap.core.Timeline {
  // Nothing animates under the popup: entrances still running land on their final state now.
  settleEntrances()
  const tl = cleanTimeline()
  const pcts = parts(popup, 'pct').slice(0, 2)
  pcts.forEach((pct) => {
    const to = Number(pct.getAttribute('data-fx-num')) || 0
    const wild = !!pct.closest('[data-fx-tone="wild"], [data-fx-match="opposite"]')
    tl.add(countTo(pct, to, { from: wild ? 100 : 0, duration: 0.45 }), 0.26)
  })
  if (!isReduced()) parts(popup, 'sticker').slice(0, 2).forEach((s, i) => popSticker(tl, s, 0.26 + i * 0.08))
  return finalize(tl)
}
