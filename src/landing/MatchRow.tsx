import type { CSSProperties, ReactNode } from 'react'
import type { Match } from '@/lib/types'
import { Avatar, Chip, Sticker } from '@/ui'

/** fx part "sticker" on the shared Sticker primitive; tone follows the match kind. */
export function MatchSticker({ kind, children }: { kind: Match['kind']; children: ReactNode }) {
  return (
    <span data-fx-part="sticker" className="lp-sticker-hook">
      <Sticker tone={kind === 'twin' ? 'signal' : 'wild'}>{children}</Sticker>
    </span>
  )
}

/** The body of a rail row; used by twin rows and by the opposite's profile face. */
export function MatchRowBody({ match, locked }: { match: Match; locked: boolean }) {
  const featured = match.kind === 'twin' && match.rank === 1
  const sleeve = featured ? 72 : 48
  return (
    <div className="lp-rowbody" data-featured={featured ? '' : undefined}>
      <span className="lp-rowbody__rank lp-display" data-fx-part="rank">
        {match.kind === 'twin' ? match.rank : '∞'}
      </span>
      <span className="lp-rowbody__sleeve lp-sleeve" style={{ width: sleeve, height: sleeve }}>
        <span className="lp-glyph" data-fx-part="glyph" aria-hidden>
          ◎
        </span>
        <span className="lp-avatar block" data-fx-part="avatar">
          <Avatar handle={match.handle} name={match.displayName} size={sleeve} src={match.avatarUrl} />
        </span>
      </span>
      <span className="lp-rowbody__who">
        <span className="relative block min-w-0">
          <span className="lp-name block min-w-0" data-fx-part="name">
            <span className="block truncate font-semibold">{match.displayName}</span>
            <span className="lp-label block truncate">{match.city}</span>
          </span>
          <i className="lp-redact" data-fx-part="redact" aria-hidden />
          {locked && <span className="sr-only">Anonymous {match.kind === 'twin' ? 'audio twin' : 'audio opposite'}</span>}
        </span>
        <span className="lp-rowbody__chips">
          {(match.kind === 'twin' ? match.sharedGenres : match.topGenres).slice(0, 3).map((g) => (
            <Chip key={g}>{g}</Chip>
          ))}
        </span>
      </span>
      <span className="lp-rowbody__score">
        <span className="lp-rowbody__pct lp-display">
          <span className="fx-num" data-fx-part="pct" data-fx-num={match.matchPct}>
            {match.matchPct}
          </span>
          <span>%</span>
        </span>
        <span className="lp-track">
          <i
            className="fx-bar fx-bar--meter"
            data-fx-part="meter"
            style={{ '--v': match.matchPct / 100 } as CSSProperties}
          />
        </span>
      </span>
    </div>
  )
}
