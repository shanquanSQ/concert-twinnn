import { useRef, useState, type ChangeEvent, type CSSProperties } from 'react'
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

const SLEEVE = 160

export function YouSection({ personas, me, session, onSwitch, onProfileChanged }: Props) {
  const own = !!me && session?.handle === me.handle
  const label = session ? 'Logged in as' : 'Viewing as'
  return (
    <div className="lp-you">
      <div className="lp-you__col" data-fx-item>
        {me ? (
          <div className="grid justify-items-start gap-3">
            {own ? (
              <AvatarUpload key={me.handle} me={me} onProfileChanged={onProfileChanged} />
            ) : (
              <span className="lp-sleeve lp-you__sleeve">
                <Avatar handle={me.handle} name={me.displayName} size={SLEEVE} src={me.avatarUrl} />
              </span>
            )}
            <div className="min-w-0 max-w-full">
              <h3 className="lp-you__name">{me.displayName}</h3>
              <p className="lp-label">{me.city}</p>
            </div>
          </div>
        ) : (
          <Skeleton className="lp-you__sleeve h-40 w-40" />
        )}

        <div className="lp-tabs" role="radiogroup" aria-label={label}>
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
              <span className="relative">{p.displayName.split(' ')[0]}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="lp-you__col" data-fx-item>
        {me ? (
          <>
            <div>
              <h4 className="lp-label mb-2">Top artists</h4>
              <ol className="lp-tracklist">
                {me.topArtists.map((a, i) => (
                  <li key={a} className="lp-track-row">
                    <span className="lp-track-row__n">{String(i + 1).padStart(2, '0')}</span>
                    <span className="truncate">{a}</span>
                    <i className="lp-track-row__rule" aria-hidden />
                    <i className="lp-track-row__rank" style={{ '--r': Math.max(1, 5 - i) / 5 } as CSSProperties} aria-hidden />
                  </li>
                ))}
              </ol>
            </div>
            <div>
              <h4 className="lp-label mb-2">Top genres</h4>
              <div className="flex flex-wrap gap-1.5">
                {me.topGenres.map((g) => (
                  <Chip key={g}>{g}</Chip>
                ))}
              </div>
            </div>
          </>
        ) : (
          <Skeleton className="h-48 w-full" />
        )}
      </div>

      <div className="lp-you__col" data-fx-item>
        <h4 className="lp-label">Taste profile</h4>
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
        className="lp-sleeve lp-you__sleeve lp-you__upload disabled:opacity-50"
        onClick={() => input.current?.click()}
      >
        <Avatar handle={me.handle} name={me.displayName} size={SLEEVE} src={me.avatarUrl} />
        <span className="lp-you__upload-tag" aria-hidden>
          Change
        </span>
      </button>
      <input ref={input} type="file" accept={AVATAR_ACCEPT} hidden onChange={upload} />
      {error && (
        <p role="alert" className="lp-error max-w-40 text-xs">
          {error}
        </p>
      )}
    </div>
  )
}
