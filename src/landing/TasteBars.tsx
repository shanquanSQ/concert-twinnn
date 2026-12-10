import { useRef, type CSSProperties } from 'react'
import type { TasteDim } from '@/lib/types'
import { morphBars, useGSAP } from '@/fx'
import { signed } from './format'

const GROUPS: { key: TasteDim['group']; title: string }[] = [
  { key: 'genre', title: 'Genres' },
  { key: 'trait', title: 'Traits' },
]

export function TasteBars({ dims, vectorKey }: { dims: TasteDim[]; vectorKey: string }) {
  const root = useRef<HTMLDivElement>(null)

  useGSAP(
    () => {
      if (root.current && vectorKey) morphBars(root.current)
    },
    { scope: root, dependencies: [vectorKey] },
  )

  return (
    <div ref={root} className="lp-eq">
      {GROUPS.map((g) => (
        <div key={g.key}>
          <h5 className="lp-eq__group">{g.title}</h5>
          <ul className="grid gap-2">
            {dims
              .filter((d) => d.group === g.key)
              .map((d) => {
                const pct = Math.round(d.value * 100)
                return (
                  <li key={d.key} className="lp-eq__row">
                    <span className="lp-label truncate">{d.label}</span>
                    <span className="lp-track lp-track--signed lp-eq__track">
                      <i className="fx-bar" data-fx-bar data-neg={d.value < 0 ? '' : undefined} style={{ '--v': d.value } as CSSProperties} />
                    </span>
                    <span className="fx-num" data-fx-num={pct}>
                      {signed(pct)}
                    </span>
                  </li>
                )
              })}
          </ul>
        </div>
      ))}
    </div>
  )
}
