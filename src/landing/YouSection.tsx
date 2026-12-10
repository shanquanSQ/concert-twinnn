import { useRef, useState, type ChangeEvent } from 'react'
import type { Session } from '@/lib/auth'
import { AVATAR_ACCEPT, uploadAvatar } from '@/lib/profile'
import type { Persona } from '@/lib/types'
import { Avatar, Chip, Skeleton } from '@/ui'
import { TasteBars } from './TasteBars'
import { TasteSync } from './TasteSync'

type Props = {
  personas: Persona[] | null
  me: Persona | undefined
  session: Session
  /** Logged out: view as. Logged in: sign in as. */
  onSwitch: (handle: string) => void
  /** Re-fetches the persona, concerts and matches after a profile write. */
  onProfileChanged: () => void
}

export function YouSection({ personas, me, session, onSwitch, onProfileChanged }: Props) {
  const own = !!me && session?.handle === me.handle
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
            {own ? (
              <AvatarUpload key={me.handle} me={me} onProfileChanged={onProfileChanged} />
            ) : (
              <Avatar handle={me.handle} name={me.displayName} size={64} src={me.avatarUrl} />
            )}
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
        {me ? (
          // The key includes the values so the bars also morph after a re-sync.
          <TasteBars dims={me.dims} vectorKey={`${me.handle}:${me.dims.map((d) => d.value).join()}`} />
        ) : (
          <Skeleton className="h-64 w-full" />
        )}
        {me && own && <TasteSync key={me.handle} onRepeat={me.onRepeat} onProfileChanged={onProfileChanged} />}
      </div>
    </div>
  )
}

function AvatarUpload({ me, onProfileChanged }: { me: Persona; onProfileChanged: () => void }) {
  const input = useRef<HTMLInputElement>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const upload = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    setBusy(true)
    setError(null)
    uploadAvatar(file)
      .then(onProfileChanged, (err: Error) => setError(err.message))
      .finally(() => setBusy(false))
  }

  return (
    <div className="grid justify-items-start gap-1">
      <button
        type="button"
        data-fx="press"
        aria-label="Upload avatar"
        title="Upload avatar"
        disabled={busy}
        className="rounded-full disabled:opacity-50"
        onClick={() => input.current?.click()}
      >
        <Avatar handle={me.handle} name={me.displayName} size={64} src={me.avatarUrl} />
      </button>
      <input ref={input} type="file" accept={AVATAR_ACCEPT} hidden onChange={upload} />
      {error && (
        <p role="alert" className="lp-error max-w-32 text-xs">
          {error}
        </p>
      )}
    </div>
  )
}
