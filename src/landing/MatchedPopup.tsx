import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import type { Match } from '@/lib/types'
import { isReduced, popupFx, runWithButton, useGSAP } from '@/fx'
import { Avatar, Button } from '@/ui'
import { MatchSticker } from './MatchRow'

type Props = { twin: Match; opposite: Match | undefined; artist: string; onSayHi: () => Promise<void>; onClose: () => void }

// Matches the exit keyframes in css/popup.css. The timer is the only thing that unmounts, so a stalled frame cannot leave it stuck.
const EXIT_MS = 160

/** "You're matched" moment. Portaled to <body> and fixed to the centre of the viewport, so it shows wherever the user is scrolled. */
export function MatchedPopup({ twin, opposite, artist, onSayHi, onClose }: Props) {
  const rootRef = useRef<HTMLDivElement>(null)
  const card = useRef<HTMLDivElement>(null)
  const close = useRef(onClose)
  close.current = onClose
  const [leaving, setLeaving] = useState(false)
  const left = useRef(false)
  const dismiss = () => {
    if (left.current) return
    left.current = true
    setLeaving(true)
    window.setTimeout(() => close.current(), isReduced() ? 0 : EXIT_MS)
  }
  const dismissRef = useRef(dismiss)
  dismissRef.current = dismiss

  useEffect(() => {
    card.current?.focus({ preventScroll: true })
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && dismissRef.current()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  useGSAP(() => {
    if (rootRef.current) popupFx(rootRef.current)
  })

  return createPortal(
    <div
      ref={rootRef}
      className="lp lp-pop"
      data-fx-popup
      data-leaving={leaving ? '' : undefined}
      data-reduced={isReduced() ? '' : undefined}
      onClick={dismiss}
    >
      <i className="lp-pop__flash lp-pop__flash--bone" aria-hidden />
      <i className="lp-pop__flash lp-pop__flash--signal" aria-hidden />
      <div
        ref={card}
        role="dialog"
        aria-modal="true"
        aria-labelledby="lp-popup-title"
        tabIndex={-1}
        className="lp-pop__card"
        onClick={(e) => e.stopPropagation()}
      >
        <button type="button" className="lp-pop__close" aria-label="Close" onClick={dismiss}>
          ×
        </button>
        <p className="lp-label lp-pop__kicker">{artist}</p>
        <h3 id="lp-popup-title" className="lp-display lp-pop__title">
          You're matched
        </h3>
        <div className="lp-pop__pair" data-solo={opposite ? undefined : ''}>
          <Field label="Most similar" sticker="Twin" match={twin} />
          {opposite && <Field label="Least similar" sticker="Wildcard" match={opposite} />}
        </div>
        <Button
          onClick={(e) => runWithButton(e.currentTarget, onSayHi).then(dismiss, (err) => console.warn('Say hi failed', err))}
          className="lp-pop__cta"
        >
          Say hi
        </Button>
      </div>
    </div>,
    document.body,
  )
}

function Field({ label, sticker, match }: { label: string; sticker: string; match: Match }) {
  return (
    <div className="lp-pop__field" data-kind={match.kind} data-fx-match={match.kind}>
      <i className="lp-pop__slab" aria-hidden />
      <div className="lp-pop__body">
        <MatchSticker kind={match.kind}>{sticker}</MatchSticker>
        <span className="lp-sleeve lp-pop__sleeve">
          <Avatar handle={match.handle} name={match.displayName} size={96} src={match.avatarUrl} />
        </span>
        <p className="lp-display lp-pop__name">{match.displayName}</p>
        <p className="lp-label">{match.city}</p>
        <p className="lp-pop__pct lp-display">
          <span className="fx-num" data-fx-part="pct" data-fx-num={match.matchPct}>
            {match.matchPct}
          </span>
          %
        </p>
        <p className="lp-label">{label}</p>
      </div>
    </div>
  )
}
