import type { Session } from '@/lib/auth'
import type { Persona } from '@/lib/types'
import { Avatar, Chip, Skeleton } from '@/ui'
import { TasteBars } from './TasteBars'

type Props = {
  personas: Persona[] | null
  me: Persona | undefined
  session: Session
  /** Logged out: view as. Logged in: sign in as. */
  onSwitch: (handle: string) => void
  /** Re-fetches the persona, concerts and matches after a profile write. */
  onProfileChanged: () => void
}

export function YouSection({ personas, me, session, onSwitch }: Props) {
  const label = session ? 'Logged in as' : 'Viewing as'
  return (
    <div className="grid gap-5 lg:grid-cols-[300px_1fr]">
      <div className="grid content-start gap-4">
        <div className="flex flex-wrap items-center gap-2" role="radiogroup" aria-label={label}>
          <span className="lp-label w-full">{label}</span>
          {personas?.map((p) => (
            <button
              key={p.handle}
              type="button"
              role="radio"
              aria-checked={p.handle === me?.handle}
              data-fx="press"
              data-selected={p.handle === me?.handle ? '' : undefined}
              className="lp-switch"
              onClick={() => onSwitch(p.handle)}
            >
              {p.displayName.split(' ')[0]}
            </button>
          ))}
        </div>

        {me ? (
          <div className="flex items-center gap-4">
            <Avatar handle={me.handle} name={me.displayName} size={64} />
            <div className="min-w-0">
              <h2 className="truncate text-xl font-semibold">{me.displayName}</h2>
              <p className="text-sm text-muted">{me.city}</p>
            </div>
          </div>
        ) : (
          <Skeleton className="h-16 w-full" />
        )}

        {me && (
          <>
            <div>
              <h4 className="lp-label mb-2">Top genres</h4>
              <div className="flex flex-wrap gap-1.5">
                {me.topGenres.map((g) => (
                  <Chip key={g}>{g}</Chip>
                ))}
              </div>
            </div>
            <div>
              <h4 className="lp-label mb-2">Top artists</h4>
              <ol className="grid gap-1 text-sm">
                {me.topArtists.map((a, i) => (
                  <li key={a} className="flex gap-2">
                    <span className="w-4 tabular-nums text-muted">{i + 1}</span>
                    {a}
                  </li>
                ))}
              </ol>
            </div>
          </>
        )}
      </div>

      <div>
        <h3 className="mb-3 font-semibold">Your taste</h3>
        {me ? <TasteBars dims={me.dims} vectorKey={me.handle} /> : <Skeleton className="h-64 w-full" />}
      </div>
    </div>
  )
}
