import { useRef, useState } from 'react'
import { Button } from '@/ui'
import { useChatFx } from '../index'
import { chat } from '../fixtures'

type Msg = { key: number; own: boolean; body: string }
let seq = 0
const msg = (own: boolean, body: string): Msg => ({ key: ++seq, own, body })
const history = () => chat.slice(0, 2).map((l) => msg(l.from === 'me', l.body))

export default function ChatDemo() {
  const scroller = useRef<HTMLDivElement>(null)
  const [thread, setThread] = useState('a')
  const [msgs, setMsgs] = useState<Msg[]>(history)
  const [line, setLine] = useState(2)
  const { held, jump } = useChatFx(scroller, { threadKey: thread, count: msgs.length, live: true })
  const add = (...m: Msg[]) => setMsgs((list) => [...list, ...m])

  const next = () => {
    const l = chat[line % chat.length]
    add(msg(l.from === 'me', l.body))
    setLine(line + 1)
  }

  return (
    <div className="flex flex-col gap-3 text-sm">
      <div className="flex flex-wrap gap-2">
        <Button onClick={next}>next scripted line</Button>
        <Button variant="ghost" onClick={() => add(msg(true, 'sending one of mine'))}>send own</Button>
        <Button variant="ghost" onClick={() => add(msg(false, 'incoming message'))}>incoming</Button>
        <Button variant="ghost" onClick={() => add(...Array.from({ length: 5 }, (_, i) => msg(false, `burst ${i + 1}`)))}>burst x5</Button>
        <Button variant="ghost" onClick={() => { setThread((t) => (t === 'a' ? 'b' : 'a')); setMsgs(history()) }}>switch thread</Button>
      </div>
      <div className="relative">
        <div ref={scroller} className="h-56 overflow-y-auto rounded-md border border-line bg-bg p-3">
          <ul className="flex flex-col gap-2 pb-4">
            {msgs.map((m) => (
              <li key={m.key} data-fx-msg data-own={m.own} className={`max-w-[75%] rounded-md px-3 py-1.5 ${m.own ? 'self-end bg-accent text-accent-fg' : 'self-start bg-surface-2'}`}>
                {m.body}
              </li>
            ))}
          </ul>
        </div>
        {held && (
          <button type="button" onClick={jump} className="absolute bottom-3 left-1/2 -ml-16 w-32 rounded-full bg-surface-2 py-1 text-xs transition-colors hover:bg-line">
            New messages
          </button>
        )}
      </div>
    </div>
  )
}
