import { useEffect, useRef } from 'react'
import type { Match } from '@/lib/types'
import { pop, show, useGSAP } from '@/fx'
import { Avatar, Button } from '@/ui'

type Props = { twin: Match; artist: string; onClose: () => void }

/** "You're matched" moment. Rendered inside the match section, so it can never cover the hero title. */
export function MatchedPopup({ twin, artist, onClose }: Props) {
  const card = useRef<HTMLDivElement>(null)
  const pct = useRef<HTMLSpanElement>(null)

  useGSAP(() => {
    if (!card.current) return
    show(card.current, { y: 12 })
    if (pct.current) pop(pct.current)
  })

  useEffect(() => {
    card.current?.focus({ preventScroll: true })
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  return (
    <div className="lp-popup" onClick={onClose}>
      <div
        ref={card}
        role="dialog"
        aria-modal="true"
        aria-labelledby="lp-popup-title"
        tabIndex={-1}
        className="lp-popup__card"
        onClick={(e) => e.stopPropagation()}
      >
        <p className="lp-label">{artist}</p>
        <h3 id="lp-popup-title" className="text-2xl font-extrabold tracking-tight">
          You're matched
        </h3>
        <Avatar handle={twin.handle} name={twin.displayName} size={72} />
        <p className="text-lg font-semibold">{twin.displayName}</p>
        <p className="text-sm text-muted">
          Your #1 audio twin ·{' '}
          <span ref={pct} className="inline-block font-semibold text-accent">
            {twin.matchPct}% match
          </span>
        </p>
        <Button onClick={onClose}>Say hi</Button>
      </div>
    </div>
  )
}
