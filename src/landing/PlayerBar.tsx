import type { MouseEvent } from 'react'
import type { Concert } from '@/lib/types'
import { Button, Cover } from '@/ui'
import type { MatchesState } from './MatchReveal'
import { formatDate } from './format'

type Props = {
  concert: Concert | undefined
  /** The picked concert's matches once they are live, else null. */
  matches: MatchesState | null
  /** Show Replay instead of "I'm going". */
  replay: boolean
  onGo: (e: MouseEvent<HTMLButtonElement>) => void
  onReplay: () => void
}

/** Fixed "now matching" bar: keeps the picked concert and the main action in reach. */
export function PlayerBar({ concert, matches, replay, onGo, onReplay }: Props) {
  const list = matches?.list ?? []
  const twin = list.filter((m) => m.kind === 'twin').sort((a, b) => a.rank - b.rank)[0]
  const wild = list.find((m) => m.kind === 'opposite')

  return (
    <section className="lp-player" aria-label="Now matching">
      <div className="lp-player__inner">
        <div className="lp-player__now">
          {concert ? (
            <Cover seed={concert.slug} size={40} className="lp-player__cover" />
          ) : (
            <span className="lp-player__cover" />
          )}
          <div className="min-w-0">
            <p className="lp-player__artist">{concert?.artistName ?? 'Pick a show'}</p>
            <p className="lp-label truncate">{concert ? `${concert.venue} · ${formatDate(concert.startsAt)}` : 'Side B'}</p>
          </div>
          {list.length > 0 && (
            <span className="fx-eq" aria-hidden>
              <i />
              <i />
              <i />
            </span>
          )}
        </div>

        <div className="lp-player__action">
          {replay ? (
            <Button key="replay" variant="ghost" onClick={onReplay}>
              Replay
            </Button>
          ) : (
            <Button key="go" variant="primary" onClick={onGo} disabled={!concert}>
              I'm going
            </Button>
          )}
        </div>

        <p className="lp-player__range">
          {twin ? (
            <span className="lp-player__pct lp-player__pct--twin">
              <span className="sr-only">Twin </span>
              {twin.matchPct}%
            </span>
          ) : (
            <span className="lp-label">Twin</span>
          )}
          <i className="lp-player__rule" aria-hidden />
          {wild ? (
            <span className="lp-player__pct lp-player__pct--wild">
              <span className="sr-only">Wildcard </span>
              {wild.matchPct}%
            </span>
          ) : (
            <span className="lp-label">Wildcard</span>
          )}
        </p>
      </div>
    </section>
  )
}
