import type { MouseEvent } from 'react'
import type { Concert } from '@/lib/types'
import { stamp } from '@/fx'
import { Button, Cover, Input, Skeleton, Sticker } from '@/ui'
import { matchesQuery } from './format'

type Props = {
  concerts: Concert[] | null
  query: string
  onQuery: (q: string) => void
  selected: string | null
  onSelect: (slug: string) => void
  /** Slugs the logged-in persona is going to (empty when logged out). */
  going: string[]
  onGo: (e: MouseEvent<HTMLButtonElement>) => void
  /** Set only when the selected concert is attendance the persona added (seeded attendance has no leave). */
  onLeave?: (e: MouseEvent<HTMLButtonElement>) => void
}

const dayFmt = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', timeZone: 'Asia/Singapore' })
const timeFmt = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', hour12: false, timeZone: 'Asia/Singapore' })

export function ConcertPicker({ concerts, query, onQuery, selected, onSelect, going, onGo, onLeave }: Props) {
  const shown = concerts?.filter((c) => matchesQuery(c, query)) ?? []
  const artist = concerts?.find((c) => c.slug === selected)?.artistName
  const isGoing = !!selected && going.includes(selected)

  const pick = (el: HTMLElement, slug: string) => {
    if (slug !== selected) {
      const art = el.querySelector<HTMLElement>('.lp-show__art')
      if (art) stamp(art)
    }
    onSelect(slug)
  }

  return (
    <div className="grid gap-5">
      <label className="grid max-w-md gap-1.5">
        <span className="lp-label">Where are you going?</span>
        <Input value={query} onChange={(e) => onQuery(e.target.value)} placeholder="Artist, venue or city" />
      </label>

      {!concerts && (
        <div className="lp-shows" aria-busy="true">
          {[0, 1, 2, 3, 4].map((i) => (
            <Skeleton key={i} className="aspect-square w-full" />
          ))}
        </div>
      )}

      {concerts && shown.length === 0 && <p className="text-sm text-muted">No concerts match "{query}".</p>}

      {shown.length > 0 && (
        <ul className="lp-shows" role="listbox" aria-label="Concerts">
          {shown.map((c) => {
            const at = new Date(c.startsAt)
            return (
              <li
                key={c.slug}
                role="option"
                aria-selected={c.slug === selected}
                tabIndex={0}
                data-fx="press lift"
                data-fx-item
                data-selected={c.slug === selected ? '' : undefined}
                className="lp-show"
                onClick={(e) => pick(e.currentTarget, c.slug)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault()
                    pick(e.currentTarget, c.slug)
                  }
                }}
              >
                <span className="lp-show__frame">
                  <i data-fx-part="offset" className="lp-show__offset" aria-hidden />
                  <span className="lp-show__art">
                    <Cover seed={c.slug} className="lp-show__cover" />
                    <span className="lp-show__date">
                      {dayFmt.format(at).toUpperCase()}
                      <br />
                      {timeFmt.format(at)}
                    </span>
                    <span data-fx-part="sticker" className="lp-show__fit">
                      <Sticker>{c.fitPct}% FIT</Sticker>
                    </span>
                    <span className="lp-show__name">{c.artistName}</span>
                  </span>
                </span>
                <span className="lp-label block truncate">
                  {c.venue}, {c.city}
                </span>
                <span className="lp-label block">
                  {c.attendeeCount} going{going.includes(c.slug) && <span className="text-accent"> · Going</span>}
                </span>
              </li>
            )
          })}
        </ul>
      )}

      <div className="flex flex-wrap gap-2">
        <Button variant="primary" className="lp-go" onClick={onGo} disabled={!selected}>
          {isGoing ? 'Going' : "I'm going"}
          {artist && ` to ${artist}`}
        </Button>
        {onLeave && (
          <Button variant="ghost" onClick={onLeave}>
            Not going
          </Button>
        )}
      </div>
    </div>
  )
}
