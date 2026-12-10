import { useRef, useState, type CSSProperties } from 'react'
import { Button } from '@/ui'
import { morphBars, useGSAP } from '../index'
import { dims } from '../fixtures'

const signed = (n: number) => (n > 0 ? `+${n}` : String(n))

export default function BarsDemo() {
  const root = useRef<HTMLDivElement>(null)
  const [values, setValues] = useState(() => dims.map((d) => d.value))
  const vectorKey = values.join(',')

  useGSAP(() => { if (root.current) morphBars(root.current) }, { scope: root, dependencies: [vectorKey] })

  return (
    <div className="flex flex-col gap-3 text-sm">
      <div className="flex gap-2">
        <Button onClick={() => setValues(dims.map(() => Math.round((Math.random() * 2 - 1) * 100) / 100))}>randomise</Button>
        <Button variant="ghost" onClick={() => setValues(values.map((v) => -v))}>flip signs</Button>
      </div>
      <div ref={root} className="grid grid-cols-2 gap-x-8 gap-y-2">
        {dims.map((d, i) => {
          const pct = Math.round(values[i] * 100)
          return (
            <div key={d.key} className="grid grid-cols-[7rem_1fr_3rem] items-center gap-3">
              <span className="truncate text-muted">{d.label}</span>
              <div className="fx-bar-track rounded-sm bg-surface-2 text-muted">
                <i className={`fx-bar ${values[i] < 0 ? 'bg-negative' : 'bg-accent'}`} data-fx-bar style={{ '--v': values[i] } as CSSProperties} />
              </div>
              <span className="fx-num text-xs" data-fx-num={pct}>{signed(pct)}</span>
            </div>
          )
        })}
      </div>
    </div>
  )
}
