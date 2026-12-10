import { useEffect, useRef, useState } from 'react'
import { runWithButton } from '@/fx'
import { listArtists, syncTaste } from '@/lib/profile'
import { Button, Chip } from '@/ui'

type Props = { onRepeat: string | null; onProfileChanged: () => void }

export function TasteSync({ onRepeat, onProfileChanged }: Props) {
  const root = useRef<HTMLDivElement>(null)
  const [artists, setArtists] = useState<string[]>([])
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    listArtists().then(setArtists, () => setFailed(true))
  }, [])

  const sync = (next: string | null) => {
    const button = root.current?.querySelector<HTMLButtonElement>('[data-sync]')
    if (busy || !button) return
    setBusy(true)
    setFailed(false)
    runWithButton(button, () => syncTaste(next))
      .then(onProfileChanged, () => setFailed(true))
      .finally(() => setBusy(false))
  }

  return (
    <div ref={root} className="mt-5 grid justify-items-start gap-3">
      <h4 className="lp-label">On repeat</h4>
      <div className="flex flex-wrap gap-1.5">
        {artists.map((a) => (
          <button
            key={a}
            type="button"
            data-fx="press"
            aria-pressed={a === onRepeat}
            disabled={busy}
            className="lp-chip-btn"
            onClick={() => sync(a === onRepeat ? null : a)}
          >
            <Chip active={a === onRepeat}>{a}</Chip>
          </button>
        ))}
      </div>
      <Button data-sync variant="ghost" onClick={() => sync(onRepeat)}>
        Re-sync taste
      </Button>
      {failed && (
        <p role="alert" className="lp-error text-sm">
          Couldn't sync your taste. Try again.
        </p>
      )}
    </div>
  )
}
