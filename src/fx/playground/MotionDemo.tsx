// Fixtures for the redesign motion catalogue (MX-01..07, MX-10). MX-03 lives in Core, MX-08/09 in Reveal.
import { useRef, useState, type CSSProperties, type RefObject } from 'react'
import { Button } from '@/ui'
import { cutIn, flash, fxPerf, heroIntro, popupFx, slashIn, stamp, sweep, useGSAP } from '../index'
import { personas } from '../fixtures'
import { Card, leftovers, useFxLog } from './log'

const WILD: CSSProperties = { background: 'var(--color-wild, #8f6bff)', color: 'var(--color-bg, #0a090b)' }
const ACCENT = 'bg-accent text-accent-fg'

// Runs `play` on mount (so a key change replays it), reports fxPerf and the leftover check once it completes.
function usePlay(root: RefObject<HTMLElement | null>, name: string, say: (l: string) => void, play: (el: HTMLElement) => gsap.core.Animation) {
  useGSAP(() => {
    const el = root.current
    if (!el) return
    fxPerf(play(el), name).then(() => setTimeout(() => say(leftovers(el)), 50))
  }, { scope: root })
}

export default function MotionDemo() {
  return (
    <div className="grid gap-4">
      <HeroCard />
      <SlashCard />
      <div className="grid gap-4 md:grid-cols-2">
        <SweepCard />
        <StampCard />
        <CutInCard />
        <FlashCard />
      </div>
      <PopupCard />
      <LoopsCard />
    </div>
  )
}

// ---- MX-01 -------------------------------------------------------------------

function HeroCard() {
  const [run, setRun] = useState(0)
  const { lines, say } = useFxLog('MX-01')
  return (
    <Card title="MX-01 boot cut (0.62 s)" lines={lines} actions={<Button variant="ghost" onClick={() => setRun((r) => r + 1)}>replay</Button>}>
      <HeroStage key={run} say={say} />
    </Card>
  )
}

function HeroStage({ say }: { say: (l: string) => void }) {
  const root = useRef<HTMLElement>(null)
  usePlay(root, 'MX-01 hero', say, heroIntro)
  const line = (text: string, slab = false) => (
    <span className="block overflow-hidden">
      <span className="relative inline-block px-2">
        {slab && <i data-fx-part="slab" className={`absolute inset-0 ${ACCENT}`} aria-hidden />}
        <span data-fx-part="line" className="relative block">{text}</span>
      </span>
    </span>
  )
  return (
    <header ref={root} data-fx-hero className="relative h-64 overflow-hidden rounded-sm p-6"
      style={{ background: 'linear-gradient(120deg, #3b3643, #121014 60%, #1f4e5a)' }}>
      <i data-fx-part="shutter" className="invisible absolute inset-y-0 left-0 z-10 w-1/2 bg-bg" aria-hidden />
      <i data-fx-part="shutter" className="invisible absolute inset-y-0 right-0 z-10 w-1/2 bg-bg" aria-hidden />
      <p data-fx-part="copy" className="text-xs uppercase tracking-widest text-muted">Your next show, together</p>
      <h1 className="my-2 text-5xl font-black uppercase leading-[0.86]">
        {line('Matched')}
        {line('Audio')}
        {line('Twin', true)}
      </h1>
      <p data-fx-part="copy" className="text-sm text-muted">Matched on your music taste.</p>
      <i data-fx-part="range" className="mt-3 block h-0.5 w-64 bg-accent" aria-hidden />
    </header>
  )
}

// ---- MX-02 -------------------------------------------------------------------

function SlashCard() {
  const [run, setRun] = useState(0)
  const { lines, say } = useFxLog('MX-02')
  return (
    <Card title="MX-02 slash-in (0.6 s or less)" lines={lines} actions={<Button variant="ghost" onClick={() => setRun((r) => r + 1)}>replay</Button>}>
      <SlashStage key={run} say={say} />
    </Card>
  )
}

function SlashStage({ say }: { say: (l: string) => void }) {
  const root = useRef<HTMLElement>(null)
  usePlay(root, 'MX-02 slash-in', say, slashIn)
  return (
    <section ref={root} className="grid gap-3">
      <div className="relative w-fit px-3 py-1">
        <i data-fx-part="slab" className="absolute inset-0 bg-surface-2" aria-hidden />
        <h2 className="relative text-2xl font-black uppercase">Pick your show</h2>
      </div>
      <ul className="grid grid-cols-5 gap-3">
        {Array.from({ length: 10 }, (_, i) => (
          <li key={i} data-fx-item className="aspect-square rounded-sm bg-surface-2 p-2 text-xs text-muted">cover {i + 1}</li>
        ))}
      </ul>
    </section>
  )
}

// ---- MX-04 -------------------------------------------------------------------

function SweepCard() {
  const panel = useRef<HTMLDivElement>(null)
  const [i, setI] = useState(0)
  const { lines, say } = useFxLog('MX-04')
  const go = () => {
    const el = panel.current
    if (!el) return
    fxPerf(sweep(el).call(() => setI((n) => n + 1), [], 'swap'), 'MX-04 sweep').then(() => setTimeout(() => say(leftovers(el)), 50))
  }
  const p = personas[i % personas.length]
  return (
    <Card title="MX-04 sweep (0.36 s, swap at 0.18)" lines={lines} actions={<Button variant="ghost" onClick={go}>switch persona</Button>}>
      <div ref={panel} className="relative h-28 overflow-hidden rounded-sm bg-surface-2 p-4">
        <div className="text-2xl font-black uppercase">{p.displayName}</div>
        <div className="text-sm text-muted">{p.topArtists.slice(0, 3).join(' · ')}</div>
        <i data-fx-part="sweep" className={`invisible absolute inset-y-0 left-0 w-full [clip-path:polygon(18%_0,100%_0,82%_100%,0_100%)] ${ACCENT}`} aria-hidden />
      </div>
    </Card>
  )
}

// ---- MX-05 -------------------------------------------------------------------

function StampCard() {
  const cover = useRef<HTMLDivElement>(null)
  const { lines, say } = useFxLog('MX-05')
  const go = () => {
    const el = cover.current
    if (el) fxPerf(stamp(el), 'MX-05 stamp').then(() => setTimeout(() => say(leftovers(el)), 50))
  }
  return (
    <Card title="MX-05 stamp (0.25 s)" lines={lines} actions={<Button variant="ghost" onClick={go}>pick</Button>}>
      <div ref={cover} className="relative grid size-28 place-items-center rounded-sm bg-surface-2 text-sm outline-2 outline-accent">
        Tame Impala
        <span data-fx-part="sticker" className={`absolute -right-2 -top-2 -rotate-6 px-1.5 text-xs font-black ${ACCENT}`}>94% FIT</span>
      </div>
    </Card>
  )
}

// ---- MX-06 -------------------------------------------------------------------

const wait = (ms: number, fail = false) => new Promise<string>((ok, no) => setTimeout(() => (fail ? no(new Error('failed')) : ok('ok')), ms))

function CutInCard() {
  const { lines, say } = useFxLog('MX-06')
  const go = (ms: number, fail = false) => {
    const t0 = performance.now()
    const report = (r: string) => say(`[fx] MX-06 cut-in work=${ms}ms -> ${r} after ${Math.round(performance.now() - t0)}ms; ${leftovers(null)}`)
    cutIn('Locked in · Tame Impala', wait(ms, fail)).then(report, (e: Error) => report(`rejected (${e.message})`))
  }
  return (
    <Card title="MX-06 cut-in (0.63 s or more)" lines={lines} actions={<>
      <Button variant="ghost" onClick={() => go(50)}>fast work</Button>
      <Button variant="ghost" onClick={() => go(1200)}>slow work</Button>
      <Button variant="ghost" onClick={() => go(300, true)}>failing work</Button>
    </>}>
      <p className="text-sm text-muted">The band is created on document.body and removed when it leaves.</p>
    </Card>
  )
}

// ---- flash -------------------------------------------------------------------

function FlashCard() {
  const box = useRef<HTMLDivElement>(null)
  const { lines, say } = useFxLog('flash')
  const go = (tone: 'twin' | 'wild') => {
    const el = box.current
    if (el) fxPerf(flash(el, tone), `flash ${tone}`).then(() => setTimeout(() => say(leftovers(el)), 50))
  }
  return (
    <Card title="flash (0.1 s; 3 a second at most, none when reduced)" lines={lines} actions={<>
      <Button variant="ghost" onClick={() => go('twin')}>twin</Button>
      <Button variant="ghost" onClick={() => go('wild')}>wild</Button>
    </>}>
      <div ref={box} className="relative grid h-16 place-items-center rounded-sm bg-surface-2 text-sm">
        row #1
        <i data-fx-part="flash" aria-hidden />
      </div>
    </Card>
  )
}

// ---- MX-07 -------------------------------------------------------------------

function PopupCard() {
  const [run, setRun] = useState(0)
  const { lines, say } = useFxLog('MX-07')
  return (
    <Card title="MX-07 popup accents (0.7 s)" lines={lines} actions={<Button variant="ghost" onClick={() => setRun((r) => r + 1)}>replay</Button>}>
      <PopupStage key={run} say={say} />
    </Card>
  )
}

function PopupStage({ say }: { say: (l: string) => void }) {
  const root = useRef<HTMLDivElement>(null)
  usePlay(root, 'MX-07 popup', say, popupFx)
  const field = (label: string, pct: number, wild: boolean) => (
    <div data-fx-tone={wild ? 'wild' : 'twin'} className={`relative grid gap-1 p-4 ${wild ? '' : ACCENT}`} style={wild ? WILD : undefined}>
      <span data-fx-part="sticker" className="absolute -top-3 left-3 -rotate-6 bg-bg px-1.5 text-xs font-black text-fg">{label}</span>
      <span className="text-4xl font-black"><span className="fx-num" data-fx-part="pct" data-fx-num={pct}>{pct}</span>%</span>
    </div>
  )
  return (
    <div ref={root} data-fx-popup className="grid max-w-md grid-cols-2 gap-3 pt-3">
      {field('TWIN', 95, false)}
      {field('WILDCARD', 37, true)}
    </div>
  )
}

// ---- MX-10 -------------------------------------------------------------------

function LoopsCard() {
  return (
    <Card title="MX-10 idle loops (CSS; paused when reduced)" lines={[]} actions={null}>
      <div className="flex items-center gap-4 text-accent">
        <span className="fx-eq" aria-hidden><i /><i /><i /></span>
        <div className="w-64 overflow-hidden text-sm text-fg">
          <div className="fx-marquee"><span>Locked in · Tame Impala · </span><span>Locked in · Tame Impala · </span></div>
        </div>
      </div>
    </Card>
  )
}
