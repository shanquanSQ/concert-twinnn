import { useEffect, useRef, useState, type FormEvent } from 'react'
import type { ChatLine } from '@/lib/types'
import { useChatFx } from '@/fx'
import { Button, Input } from '@/ui'

type Bubble = { key: string; own: boolean; body: string }

const FIRST_DELAY = 500
const NEXT_DELAY = 1300

/** Scripted chat preview. Remount (by key) to restart it for another match. */
export function ChatPreview({ lines, start, name }: { lines: ChatLine[]; start: boolean; name: string }) {
  const scroller = useRef<HTMLDivElement>(null)
  const [bubbles, setBubbles] = useState<Bubble[]>([])
  const [next, setNext] = useState(0)
  const [draft, setDraft] = useState('')

  useEffect(() => {
    if (!start || next >= lines.length) return
    const t = window.setTimeout(
      () => {
        const line = lines[next]
        setBubbles((b) => [...b, { key: `s${next}`, own: line.from === 'me', body: line.body }])
        setNext(next + 1)
      },
      next === 0 ? FIRST_DELAY : NEXT_DELAY,
    )
    return () => window.clearTimeout(t)
  }, [start, next, lines])

  useChatFx(scroller, { threadKey: name, count: bubbles.length, live: start })

  const send = (e: FormEvent) => {
    e.preventDefault()
    const body = draft.trim()
    if (!body) return
    setBubbles((b) => [...b, { key: `o${b.length}`, own: true, body }])
    setDraft('')
  }

  return (
    <div className="lp-chat">
      <div className="flex items-center justify-between">
        <h4 className="lp-label">Chat with {name}</h4>
        <span className="lp-preview-tag">Preview</span>
      </div>
      <div ref={scroller} className="lp-chat__scroller" aria-live="polite">
        <div className="lp-chat__list">
          {bubbles.map((b) => (
            <div
              key={b.key}
              data-fx-msg
              data-own={b.own ? '' : undefined}
              className={b.own ? 'lp-bubble lp-bubble--own' : 'lp-bubble'}
            >
              {b.body}
            </div>
          ))}
        </div>
      </div>
      <form onSubmit={send} className="flex gap-2">
        <Input
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="Say hi (preview, nothing is sent)"
          aria-label="Message (preview only)"
          className="min-w-0 flex-1"
        />
        <Button type="submit" variant="ghost">
          Send
        </Button>
      </form>
    </div>
  )
}
