// STUB (fx seed): pins the scroller to the bottom, no motion. #8 replaces the body.
import { useCallback, useLayoutEffect, type RefObject } from 'react'

export function useChatFx(
  scroller: RefObject<HTMLElement | null>,
  opts: { threadKey: string; count: number; live: boolean },
): { held: boolean; jump: () => void } {
  const jump = useCallback(() => {
    const el = scroller.current
    if (el) el.scrollTop = el.scrollHeight
  }, [scroller])
  useLayoutEffect(jump, [jump, opts.threadKey, opts.count])
  return { held: false, jump }
}
