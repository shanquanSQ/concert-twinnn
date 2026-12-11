import { useEffect, useRef, useState, type FormEvent } from 'react'
import { useChatFx } from '@/fx'
import { Button, Input } from '@/ui'
import { MAX_MESSAGE, useThread } from './useThread'

type Props = {
  concertSlug: string
  peer: string
  name: string
  /** Focus the composer when this changes to a non-zero value (and on mount if non-zero). */
  focus?: number
  onBack?: () => void
}

/** Live 1:1 thread. Same markup and lp-chat / lp-bubble classes as the scripted ChatPreview. */
export function LiveChat({ concertSlug, peer, name, focus = 0, onBack }: Props) {
  const scroller = useRef<HTMLDivElement>(null)
  const form = useRef<HTMLFormElement>(null)
  const [draft, setDraft] = useState('')
  const thread = useThread(concertSlug, peer)

  // Until history lands the thread key differs, so the history load counts as a thread switch: pinned, not animated.
  useChatFx(scroller, {
    threadKey: thread.status === 'loading' ? `${thread.key}:loading` : thread.key,
    count: thread.bubbles.length,
    live: true,
  })

  const focusComposer = (preventScroll = true) => form.current?.querySelector('input')?.focus({ preventScroll })

  useEffect(() => {
    if (focus) focusComposer(false)
  }, [focus])

  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (thread.send(draft)) setDraft('')
    focusComposer()
  }

  return (
    <div className="lp-chat">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h4 className="lp-label min-w-0 truncate">Chat with {name}</h4>
        <div className="flex shrink-0 items-center gap-2">
          {onBack && (
            <button type="button" className="lp-preview-tag" onClick={onBack}>
              Back to matches
            </button>
          )}
          <a className="lp-preview-tag" href={`/?as=${encodeURIComponent(peer)}`} target="_blank" rel="noopener">
            Reply as {name}
          </a>
        </div>
      </div>
      <div ref={scroller} className="lp-chat__scroller" aria-live="polite">
        <div className="lp-chat__list">
          {thread.status === 'error' && <p className="text-sm text-muted">Couldn't load earlier messages.</p>}
          {thread.status === 'ready' && thread.bubbles.length === 0 && (
            <p className="m-auto text-center text-sm text-muted">No messages yet. Say hi to {name}.</p>
          )}
          {thread.bubbles.map((b) => (
            <div
              key={b.key}
              data-fx-msg
              data-own={b.own ? '' : undefined}
              data-status={b.status}
              className={`${b.own ? 'lp-bubble lp-bubble--own' : 'lp-bubble'}${b.status === 'pending' ? ' opacity-60' : ''}${b.status === 'failed' ? ' opacity-60 line-through' : ''}`}
              title={b.status === 'failed' ? 'Not sent' : undefined}
            >
              {b.body}
            </div>
          ))}
          {thread.bubbles.some((b) => b.status === 'failed') && (
            <p role="alert" className="self-end text-xs text-negative">
              Not sent: you can only message people going to the same concert.
            </p>
          )}
        </div>
      </div>
      <form ref={form} onSubmit={submit} className="flex gap-2">
        <Input
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          maxLength={MAX_MESSAGE}
          placeholder={`Message ${name}`}
          aria-label={`Message ${name}`}
          className="min-w-0 flex-1"
        />
        <Button type="submit" variant="ghost" disabled={!draft.trim()}>
          Send
        </Button>
      </form>
    </div>
  )
}
