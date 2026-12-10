import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { Avatar, Button } from '@/ui'
import { getChatPreview } from '@/lib/data'
import type { Match } from '@/lib/types'
import { fxPerf, resetRevealed, revealMatches, useGSAP } from '../index'
import { concert, matchesFull } from '../fixtures'
import { leftovers } from './log'

const twins = matchesFull.filter((m) => m.kind === 'twin')
const opposite = matchesFull.filter((m) => m.kind === 'opposite')

const FIXTURES: { id: string; label: string; matches: Match[] }[] = [
  { id: '5+1', label: '5 + opposite', matches: matchesFull },
  { id: '5+0', label: '5, no opposite', matches: twins },
  { id: '4+1', label: '4 + opposite', matches: [...twins.slice(0, 4), ...opposite] },
  { id: '3+0', label: '3, no opposite', matches: twins.slice(0, 3) },
  { id: '2+1', label: '2 + opposite', matches: [...twins.slice(0, 2), ...opposite] },
  { id: '1+1', label: '1 + opposite', matches: [...twins.slice(0, 1), ...opposite] },
  { id: '0', label: 'empty', matches: [] },
]

export default function RevealDemo() {
  const [fixture, setFixture] = useState(FIXTURES[0])
  const [run, setRun] = useState(0)
  const [log, setLog] = useState<string[]>([])
  const [parts, setParts] = useState(true)
  const key = `juno:${concert.slug}:${fixture.id}`
  const say = (line: string) => setLog((l) => [line, ...l].slice(0, 6))

  useEffect(() => {
    const on = (e: Event) => say((e as CustomEvent<string>).detail)
    window.addEventListener('fx:perf', on)
    return () => window.removeEventListener('fx:perf', on)
  }, [])


  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <select
          className="h-9 rounded-md border border-line bg-surface-2 px-2"
          value={fixture.id}
          onChange={(e) => { setFixture(FIXTURES.find((f) => f.id === e.target.value)!); setRun((r) => r + 1) }}
        >
          {FIXTURES.map((f) => <option key={f.id} value={f.id}>{f.label}</option>)}
        </select>
        <Button onClick={() => setRun((r) => r + 1)}>Play (short if seen)</Button>
        <Button variant="ghost" onClick={() => { resetRevealed(key); setRun((r) => r + 1) }}>Replay full</Button>
        <Button variant="ghost" onClick={() => say(leftovers(document.querySelector('[data-fx-reveal]')))}>Check leftovers</Button>
        <label className="flex items-center gap-1 text-muted">
          <input type="checkbox" checked={parts} onChange={(e) => { setParts(e.target.checked); setRun((r) => r + 1) }} />
          MX-08 parts (off = today's landing markup)
        </label>
      </div>
      <Stage key={`${fixture.id}:${run}`} revealKey={key} matches={fixture.matches} parts={parts} onDone={(ms) => say(`onDone after ${ms}ms`)} />
      <pre className="min-h-24 rounded-md bg-bg p-3 text-xs text-muted">{log.join('\n')}</pre>
    </div>
  )
}

function Stage({ revealKey, matches, parts, onDone }: { revealKey: string; matches: Match[]; parts: boolean; onDone: (ms: number) => void }) {
  const root = useRef<HTMLElement>(null)
  const rows = matches.filter((m) => m.kind === 'twin')
  const opp = matches.find((m) => m.kind === 'opposite')
  const top = rows[0]

  useGSAP(() => {
    if (!root.current) return
    const t0 = performance.now()
    fxPerf(revealMatches(root.current, { key: revealKey, onDone: () => onDone(Math.round(performance.now() - t0)) }), 'reveal')
  }, { scope: root })

  if (!matches.length) {
    return (
      <section ref={root} data-fx-reveal className="rounded-lg border border-dashed border-line p-6 text-sm text-muted">
        No audio twins at this show yet.
      </section>
    )
  }

  return (
    <section ref={root} data-fx-reveal className="grid gap-4 md:grid-cols-[340px_1fr]">
      <aside data-fx-part="rail" className="flex flex-col gap-2">
        <header data-fx-part="rail-head" className="relative w-fit px-2 py-1">
          {parts && <i data-fx-part="slab" className="absolute inset-0 bg-surface-2" aria-hidden />}
          <h3 className="relative text-sm font-semibold">Your audio twins at {concert.artistName}</h3>
        </header>
        <ol className="flex flex-col gap-2">
          {rows.map((m) => (
            <li key={m.handle} data-fx-match="twin" data-rank={m.rank} data-fx="press" className="relative rounded-md border border-line bg-surface-2 p-3">
              {m.rank === 1 && (
                <i data-fx-part="glow" aria-hidden className="pointer-events-none absolute inset-0 rounded-md opacity-40" style={{ boxShadow: '0 0 0 1px var(--color-accent)' }} />
              )}
              <Row m={m} parts={parts} />
              {parts && m.rank === 1 && <span data-fx-part="sticker" className="absolute -right-2 -top-2 -rotate-6 bg-accent px-1.5 text-xs font-black text-accent-fg">TWIN</span>}
              {parts && <i data-fx-part="flash" aria-hidden />}
            </li>
          ))}
        </ol>
        {opp && (
          <>
            <div data-fx-part="wild-label" className="mt-2 text-xs uppercase tracking-wide text-muted">Wildcard · your audio opposite</div>
            <div data-fx-match="opposite" data-fx="press" className="relative">
              {parts && <i data-fx-part="flash" aria-hidden />}
              <div className="fx-flip rounded-md">
                <div className="fx-flip__inner rounded-md" data-fx-part="flip">
                  <div className="fx-flip__face fx-flip__face--profile border border-line bg-surface-2 p-3"><Row m={opp} parts={parts} /></div>
                  <div className="fx-flip__face fx-flip__face--cover grid place-items-center border border-line bg-surface-1 text-2xl text-muted" aria-hidden="true">?</div>
                </div>
              </div>
            </div>
          </>
        )}
      </aside>
      {top && (
        <main data-fx-part="panel" className="relative flex flex-col gap-3 overflow-hidden rounded-lg border border-line bg-surface-2 p-4 text-sm">
          {parts && <i data-fx-part="cover-slab" className="invisible absolute inset-0 z-10 bg-accent" aria-hidden />}
          <div className="flex items-center gap-3">
            <Avatar handle={top.handle} name={top.displayName} size={48} />
            <div>
              <div className="font-semibold">{top.displayName}</div>
              <div className="text-muted">{top.city} · {top.age} · {top.starSign} · {top.listensAt} · since {top.joinedYear}</div>
            </div>
          </div>
          <div className="text-muted">How we're connected: {[...top.sharedArtists, ...top.sharedGenres].join(', ')}</div>
          <ul className="flex flex-col gap-1">
            {getChatPreview(top, concert).map((l, i) => (
              <li key={i} className={`max-w-[80%] rounded-md px-3 py-1.5 ${l.from === 'me' ? 'self-end bg-accent text-accent-fg' : 'bg-surface-1'}`}>{l.body}</li>
            ))}
          </ul>
        </main>
      )}
    </section>
  )
}

function Row({ m, parts }: { m: Match; parts: boolean }) {
  return (
    <>
      <div className="flex items-center gap-3">
        {parts && <span data-fx-part="rank" className="w-5 text-center text-lg font-black">{m.kind === 'twin' ? m.rank : 'B'}</span>}
        <span className="relative grid size-9 shrink-0 place-items-center">
          <span data-fx-part="avatar" className="grid"><Avatar handle={m.handle} name={m.displayName} size={36} /></span>
          <span data-fx-part="glyph" aria-hidden className="invisible absolute inset-0 grid place-items-center rounded-full bg-surface-1 text-muted opacity-0">?</span>
        </span>
        <span className="relative min-w-0 flex-1">
          <span data-fx-part="name" className="block truncate text-sm font-medium">{m.displayName}</span>
          <i data-fx-part="redact" aria-hidden className="invisible absolute left-0 top-0.5 h-4 w-28 rounded-sm bg-line-strong opacity-0" />
          <span className="block truncate text-xs text-muted">{m.city} · {m.sharedArtists[0] ?? m.topArtists[0]}</span>
        </span>
        <span className="text-sm font-semibold tabular-nums">
          <span className="fx-num" data-fx-part="pct" data-fx-num={m.matchPct}>{m.matchPct}</span><span>%</span>
        </span>
      </div>
      <div className="relative mt-2 h-1 overflow-hidden rounded-full bg-surface-1">
        <i className={`fx-bar fx-bar--meter ${m.kind === 'opposite' ? 'bg-negative' : 'bg-accent'}`} data-fx-part="meter" style={{ '--v': m.matchPct / 100 } as CSSProperties} />
      </div>
    </>
  )
}
