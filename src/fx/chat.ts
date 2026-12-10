import { useCallback, useRef, useState, type RefObject } from 'react'
import { gsap, isReduced, useGSAP } from './gsap'
import { E } from './tokens'

const PIN_SLACK = 80
const MAX_ANIMATED = 3

export function useChatFx(
  scroller: RefObject<HTMLElement | null>,
  opts: { threadKey: string; count: number; live: boolean },
): { held: boolean; jump: () => void } {
  const [held, setHeld] = useState(false)
  const pinned = useRef(true)
  const thread = useRef<string | null>(null)

  const jump = useCallback(() => {
    const el = scroller.current
    if (el) el.scrollTop = el.scrollHeight
    pinned.current = true
    setHeld(false)
  }, [scroller])

  // "Pinned" is decided from the scroll position before the DOM grew, so it is tracked on scroll.
  useGSAP(() => {
    const el = scroller.current
    if (!el) return
    el.style.overflowAnchor = 'none'
    el.style.overscrollBehavior = 'contain'
    const onScroll = () => {
      pinned.current = el.scrollHeight - el.scrollTop - el.clientHeight <= PIN_SLACK
      if (pinned.current) setHeld(false)
    }
    el.addEventListener('scroll', onScroll, { passive: true })
    return () => el.removeEventListener('scroll', onScroll)
  }, { dependencies: [scroller] })

  useGSAP(() => {
    const el = scroller.current
    if (!el) return
    const fresh = Array.from(el.querySelectorAll<HTMLElement>('[data-fx-msg]:not([data-fx-seen])'))
    fresh.forEach((m) => m.setAttribute('data-fx-seen', ''))
    if (thread.current !== opts.threadKey) {
      // History load or thread switch: nothing animates, land pinned.
      thread.current = opts.threadKey
      jump()
      return
    }
    if (!fresh.length) return
    const newest = fresh[fresh.length - 1]
    const own = (m: Element) => m.hasAttribute('data-own') && m.getAttribute('data-own') !== 'false'
    if (opts.live && !document.hidden) {
      fresh.slice(-MAX_ANIMATED).forEach((m) => {
        const mine = own(m)
        if (isReduced()) {
          gsap.fromTo(m, { opacity: 0 }, { opacity: 1, duration: 0.15, ease: E.none, clearProps: 'opacity' })
        } else {
          gsap.fromTo(m, { opacity: 0, y: 10, scale: 0.96, transformOrigin: mine ? '100% 100%' : '0% 100%' },
            { opacity: 1, y: 0, scale: 1, duration: mine ? 0.2 : 0.3, ease: E.out, clearProps: 'transform,opacity' })
        }
      })
    }
    if (pinned.current || own(newest)) jump()
    else setHeld(true)
  }, { dependencies: [opts.count, opts.threadKey] })

  return { held, jump }
}
