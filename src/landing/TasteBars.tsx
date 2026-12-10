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
    <div ref={root} className="grid gap-5 sm:grid-cols-2">
      {GROUPS.map((g) => (
        <div key={g.key}>
          <h4 className="lp-label mb-2">{g.title}</h4>
          <ul className="grid gap-1.5">
            {dims
              .filter((d) => d.group === g.key)
              .map((d) => {
                const pct = Math.round(d.value * 100)
                return (
                  <li key={d.key} className="grid grid-cols-[7.5rem_1fr_3ch] items-center gap-3 text-sm">
                    <span className="truncate text-muted">{d.label}</span>
                    <span className="lp-track lp-track--signed">
                      <i className="fx-bar" data-fx-bar style={{ '--v': d.value } as CSSProperties} />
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
