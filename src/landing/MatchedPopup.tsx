import { useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import type { Match } from '@/lib/types'
import { pop, show, useGSAP } from '@/fx'
import { Avatar, Button } from '@/ui'

type Props = { twin: Match; opposite: Match | undefined; artist: string; onClose: () => void }

/** "You're matched" moment. Portaled to <body> and fixed to the bottom of the viewport, so it shows wherever the user is scrolled without covering the hero title. */
export function MatchedPopup({ twin, opposite, artist, onClose }: Props) {
  const card = useRef<HTMLDivElement>(null)

  useGSAP(() => {
    if (!card.current) return
    show(card.current, { y: 12 })
    card.current.querySelectorAll<HTMLElement>('[data-pct]').forEach((el) => pop(el))
  })

  useEffect(() => {
    card.current?.focus({ preventScroll: true })
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  return createPortal(
    <div className="lp lp-popup" onClick={onClose}>
      <div
        ref={card}
        role="dialog"
        aria-modal="true"
        aria-labelledby="lp-popup-title"
        aria-describedby="lp-popup-desc"
        tabIndex={-1}
        className="lp-popup__card"
        onClick={(e) => e.stopPropagation()}
      >
        <p className="lp-label">{artist}</p>
        <h3 id="lp-popup-title" className="text-2xl font-extrabold tracking-tight">
          You're matched
        </h3>
        <p id="lp-popup-desc" className="text-sm text-muted">
          {opposite
            ? 'Matched on your music taste: your closest twin and your wildcard opposite at the same concert.'
            : 'Matched on your music taste: your closest twin at this concert.'}
        </p>
        <div className="lp-popup__pair">
          <Peer label="Audio twin - most similar" match={twin} />
          {opposite && <Peer label="Wildcard - least similar" match={opposite} />}
        </div>
        <Button onClick={onClose}>Say hi</Button>
      </div>
    </div>,
    document.body,
  )
}

function Peer({ label, match }: { label: string; match: Match }) {
  return (
    <div className="lp-popup__peer" data-kind={match.kind}>
      <p className="lp-label">{label}</p>
      <Avatar handle={match.handle} name={match.displayName} size={56} />
      <p className="w-full truncate font-semibold">{match.displayName}</p>
      <p data-pct className="text-sm font-semibold text-accent">
        {match.matchPct}% match
      </p>
    </div>
  )
}
