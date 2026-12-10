import { gsap, isReduced } from './gsap'
import { D, E } from './tokens'

export type CountOpts = { from?: number; duration?: number; ease?: string; delay?: number; format?: (n: number) => string }

export function countTo(el: Element, to: number, opts: CountOpts = {}): gsap.core.Tween {
  const { from = 0, duration = D.count, ease = E.count, delay = 0, format = String } = opts
  // Write nodeValue on React's own text node; never textContent (that would replace the node React holds).
  const node = el.firstChild instanceof Text ? el.firstChild : el.appendChild(document.createTextNode(''))
  const write = (n: number) => { const s = format(Math.round(n)); if (node.nodeValue !== s) node.nodeValue = s }
  if (isReduced() || document.hidden) { write(to); return gsap.to({}, { duration: 0 }) }
  const p = { v: from }
  write(from)
  return gsap.to(p, { v: to, duration, ease, delay, onUpdate: () => write(p.v), onComplete: () => write(to) })
}
