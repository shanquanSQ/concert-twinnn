import { useRef, useState } from 'react'
import { Button } from '@/ui'
import { gsap, hide, pop, runWithButton, shake, show, useEnter } from '../index'

const wait = (ms: number, fail = false) => new Promise<void>((ok, no) => setTimeout(() => (fail ? no(new Error('nope')) : ok()), ms))

export default function CoreDemo() {
  const [widths, setWidths] = useState('')
  const [entrance, setEntrance] = useState(0)
  const box = useRef<HTMLDivElement>(null)

  // Samples the button width every frame while the action runs: min == max means no layout change.
  const measure = (btn: HTMLElement, p: Promise<unknown>) => {
    let min = Infinity
    let max = 0
    const tick = () => { const w = btn.offsetWidth; min = Math.min(min, w); max = Math.max(max, w) }
    gsap.ticker.add(tick)
    p.catch(() => undefined).finally(() => setTimeout(() => { gsap.ticker.remove(tick); setWidths(`width min ${min}px, max ${max}px`) }, 600))
  }

  return (
    <div className="flex flex-col gap-5 text-sm">
      <div className="flex flex-wrap items-center gap-3">
        <Button onClick={(e) => { const b = e.currentTarget; const p = runWithButton(b, () => wait(900)); measure(b, p) }}>Save (succeeds)</Button>
        <Button variant="ghost" onClick={(e) => { const b = e.currentTarget; const p = runWithButton(b, () => wait(700, true)).catch(() => undefined); measure(b, p) }}>Save (fails)</Button>
        <Button variant="ghost" onClick={(e) => { runWithButton(e.currentTarget, () => wait(60)) }}>Fast (no spinner)</Button>
        <span className="text-muted">{widths}</span>
      </div>

      <div className="grid grid-cols-3 gap-3">
        {['press', 'press lift', 'press lift'].map((fx, i) => (
          <div key={i} data-fx={fx} tabIndex={0} className="relative isolate cursor-pointer">
            {i === 2 && <i data-fx-part="offset" aria-hidden className="invisible absolute inset-0 -z-10 rounded-sm bg-accent opacity-0" />}
            <div className="flex items-center justify-between rounded-sm border border-line bg-surface-2 p-4 transition-colors hover:border-line-strong">
              <span>{fx}{i === 2 ? ' + offset' : ''}</span>
              <span data-fx-part="nudge" aria-hidden>→</span>
            </div>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <div ref={box} className="grid size-12 place-items-center rounded-md bg-accent text-accent-fg">fx</div>
        <Button variant="ghost" onClick={() => box.current && pop(box.current)}>pop</Button>
        <Button variant="ghost" onClick={() => box.current && shake(box.current)}>shake</Button>
        <Button variant="ghost" onClick={() => box.current && hide(box.current)}>hide</Button>
        <Button variant="ghost" onClick={() => box.current && show(box.current)}>show</Button>
        <Button variant="ghost" onClick={() => setEntrance((n) => n + 1)}>replay entrance</Button>
      </div>
      <Entrance key={entrance} />
    </div>
  )
}

function Entrance() {
  const root = useRef<HTMLDivElement>(null)
  useEnter(root)
  return (
    <div ref={root} className="grid grid-cols-3 gap-3">
      {[1, 2, 3].map((n) => <div key={n} data-fx-enter className="rounded-md border border-line bg-surface-2 p-4 text-muted">section {n}</div>)}
    </div>
  )
}
