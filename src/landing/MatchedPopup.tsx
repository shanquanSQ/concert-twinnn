import { useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import type { Match } from '@/lib/types'
import { runWithButton } from '@/fx'
import { Avatar, Button } from '@/ui'

type Props = { twin: Match; opposite: Match | undefined; artist: string; onSayHi: () => Promise<void>; onClose: () => void }

/** "You're matched" moment. Portaled to <body> and fixed to the centre of the viewport, so it shows wherever the user is scrolled. */
export function MatchedPopup({ twin, opposite, artist, onSayHi, onClose }: Props) {
  const card = useRef<HTMLDivElement>(null)
  const close = useRef(onClose)
  close.current = onClose

  useEffect(() => {
    card.current?.focus({ preventScroll: true })
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && close.current()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  return createPortal(
    <div className="lp lp-popup" onClick={onClose}>
      <div
        ref={card}
        role="dialog"
        aria-modal="true"
        aria-labelledby="lp-popup-title"
        tabIndex={-1}
        className="lp-popup__card"
        onClick={(e) => e.stopPropagation()}
      >
        <button type="button" className="lp-popup__close" aria-label="Close" onClick={onClose}>
          ×
        </button>
        <p className="lp-label">{artist}</p>
        <h3 id="lp-popup-title" className="text-xl font-semibold tracking-tight sm:text-2xl">
          You're matched
        </h3>
        <div className="lp-popup__pair">
          <Peer label="Audio twin - most similar" match={twin} />
          {opposite && <Peer label="Wildcard - least similar" match={opposite} />}
        </div>
        <Button
          onClick={(e) => runWithButton(e.currentTarget, onSayHi).then(onClose, (err) => console.warn('Say hi failed', err))}
          className="w-full sm:w-auto"
        >
          Say hi
        </Button>
      </div>
    </div>,
    document.body,
  )
}

function Peer({ label, match }: { label: string; match: Match }) {
  return (
    <div className="lp-popup__peer" data-kind={match.kind}>
      <p className="lp-label">{label}</p>
      <Avatar handle={match.handle} name={match.displayName} size={72} src={match.avatarUrl} />
      <p className="w-full truncate text-base font-semibold">{match.displayName}</p>
      <p className="text-sm text-muted">{match.city}</p>
      <p className="text-lg font-medium tabular-nums">{match.matchPct}% match</p>
    </div>
  )
}
