import type { CSSProperties } from 'react'
import type { Match } from '@/lib/types'
import { Avatar, Chip } from '@/ui'

/** The body of a rail row; used by twin rows and by the opposite's profile face. */
export function MatchRowBody({ match, locked }: { match: Match; locked: boolean }) {
  return (
    <div className="grid grid-cols-[1.5rem_2.5rem_1fr_auto] items-center gap-x-3 gap-y-1.5">
      <span className="text-xs tabular-nums text-muted">
        {match.kind === 'twin' ? `#${match.rank}` : '∞'}
      </span>
      <span className="relative size-10">
        <span className="lp-glyph" data-fx-part="glyph" aria-hidden>
          ◎
        </span>
        <span className="lp-avatar block" data-fx-part="avatar">
          <Avatar handle={match.handle} name={match.displayName} size={40} src={match.avatarUrl} />
        </span>
      </span>
      <span className="relative min-w-0">
        <span className="lp-name block min-w-0" data-fx-part="name">
          <span className="block truncate font-medium">{match.displayName}</span>
          <span className="block truncate text-xs text-muted">{match.city}</span>
        </span>
        <i className="lp-redact" data-fx-part="redact" aria-hidden />
        {locked && <span className="sr-only">Anonymous {match.kind === 'twin' ? 'audio twin' : 'audio opposite'}</span>}
      </span>
      <span className="text-right text-lg font-semibold">
        <span className="fx-num" data-fx-part="pct" data-fx-num={match.matchPct}>
          {match.matchPct}
        </span>
        <span>%</span>
      </span>
      <span className="col-span-2" />
      <span className="col-span-2 grid gap-1.5">
        <span className="lp-track">
          <i
            className="fx-bar fx-bar--meter"
            data-fx-part="meter"
            style={{ '--v': match.matchPct / 100 } as CSSProperties}
          />
        </span>
        <span className="flex flex-wrap gap-1">
          {(match.kind === 'twin' ? match.sharedGenres : match.topGenres).slice(0, 3).map((g) => (
            <Chip key={g}>{g}</Chip>
          ))}
        </span>
      </span>
    </div>
  )
}
