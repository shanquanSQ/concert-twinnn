import type { MouseEvent } from 'react'
import type { Concert } from '@/lib/types'
import { Button, Input, Skeleton } from '@/ui'
import { formatDate, matchesQuery } from './format'

type Props = {
  concerts: Concert[] | null
  query: string
  onQuery: (q: string) => void
  selected: string | null
  onSelect: (slug: string) => void
  onGo: (e: MouseEvent<HTMLButtonElement>) => void
}

export function ConcertPicker({ concerts, query, onQuery, selected, onSelect, onGo }: Props) {
  const shown = concerts?.filter((c) => matchesQuery(c, query)) ?? []

  return (
    <div className="grid gap-4">
      <label className="grid gap-1.5">
        <span className="lp-label">Where are you going?</span>
        <Input value={query} onChange={(e) => onQuery(e.target.value)} placeholder="Artist, venue or city" />
      </label>

      {!concerts && (
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-5" aria-busy="true">
          {[0, 1, 2, 3, 4].map((i) => (
            <Skeleton key={i} className="h-[104px] w-full" />
          ))}
        </div>
      )}

      {concerts && shown.length === 0 && (
        <p className="text-sm text-muted">No concerts match "{query}".</p>
      )}

      {shown.length > 0 && (
        <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-5" role="listbox" aria-label="Concerts">
          {shown.map((c) => (
            <li
              key={c.slug}
              role="option"
              aria-selected={c.slug === selected}
              tabIndex={0}
              data-fx="press lift"
              data-selected={c.slug === selected ? '' : undefined}
              className="lp-concert transition-colors"
              onClick={() => onSelect(c.slug)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault()
                  onSelect(c.slug)
                }
              }}
            >
              <span className="block truncate font-semibold">{c.artistName}</span>
              <span className="block truncate text-xs text-muted">
                {c.venue}, {c.city}
              </span>
              <span className="block text-xs text-muted">{formatDate(c.startsAt)}</span>
              <span className="mt-2 flex items-center justify-between text-xs">
                <span>{c.attendeeCount} going</span>
                <span className="font-semibold tabular-nums">{c.fitPct}% fit</span>
              </span>
            </li>
          ))}
        </ul>
      )}

      <div>
        <Button variant="primary" onClick={onGo} disabled={!selected}>
          I'm going
        </Button>
      </div>
    </div>
  )
}
