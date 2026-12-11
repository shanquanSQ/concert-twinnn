import { useCallback, useEffect, useRef, useState, type MouseEvent } from 'react'
import type { Concert, Match, Persona } from '@/lib/types'
import { STARTERS, getMatches, getPersona, joinConcert, leaveConcert, listConcerts, listPersonas, myConcerts } from '@/lib/data'
import { getSession, signInAs, useSession } from '@/lib/auth'
import { cutIn, isReduced, resetRevealed, runWithButton, sweep, useEnter } from '@/fx'
import { Button } from '@/ui'
import { ConcertPicker } from './ConcertPicker'
import { Hero } from './Hero'
import { MatchReveal, type MatchesState } from './MatchReveal'
import { PlayerBar } from './PlayerBar'
import { YouSection } from './YouSection'
import { bestFit, revealKey } from './format'
import './landing.css'

const DEFAULT_HANDLE = 'juno'
const params = new URLSearchParams(location.search)
// ?autoplay=0 holds the twins anonymous until "I'm going" (presenter-driven demo).
const AUTOPLAY = params.get('autoplay') !== '0'
// ?as=<handle> signs this tab in as that persona on load (how a second chat window is opened).
const AS = params.get('as')?.toLowerCase().match(/^[a-z0-9_-]+$/)?.[0] ?? null
if (AS) {
  params.delete('as')
  history.replaceState(history.state, '', `${location.pathname}${params.size ? `?${params}` : ''}${location.hash}`)
}

type Mine = { handle: string; list: { slug: string; seeded: boolean }[] }

type Props = { onViewed?: (persona: Persona | undefined) => void }

export function LandingPage({ onViewed }: Props) {
  const session = useSession()
  const root = useRef<HTMLDivElement>(null)
  const youBand = useRef<HTMLElement>(null)
  const initial = useRef(AS ?? getSession()?.handle ?? DEFAULT_HANDLE).current
  const current = useRef(initial)
  const signingIn = useRef<Promise<void>>(Promise.resolve())
  const loadingMine = useRef<string | null>(null)
  const mineSeq = useRef(0)
  const sayingHi = useRef(false)
  const [personas, setPersonas] = useState<Persona[] | null>(null)
  const [personasError, setPersonasError] = useState(false)
  const [viewed, setViewed] = useState<Persona>()
  const [handle, setHandle] = useState(initial)
  const [concerts, setConcerts] = useState<{ handle: string; list: Concert[] } | null>(null)
  const [mine, setMine] = useState<Mine | null>(null)
  const [query, setQuery] = useState('')
  const [picked, setPicked] = useState<string | null>(null)
  const [going, setGoing] = useState<string | null>(null)
  const [matches, setMatches] = useState<MatchesState | null>(null)
  const [armed, setArmed] = useState(AUTOPLAY)
  const [play, setPlay] = useState(0)
  const [summon, setSummon] = useState(0)

  useEnter(root)

  const loadMatches = useCallback((h: string, slug: string) => {
    const key = revealKey(h, slug)
    setGoing(slug)
    setMatches({ key, status: 'loading', list: [] })
    getMatches(h, slug).then(
      (list) => setMatches((m) => (m?.key === key ? { key, status: 'ready', list } : m)),
      () => setMatches((m) => (m?.key === key ? { key, status: 'error', list: [] } : m)),
    )
  }, [])

  // Logged in, a concert the persona is already going to wins over the best fit.
  const preselect = useCallback(
    (h: string, list: Concert[], mineList: Mine['list']) => {
      const best = bestFit(list.filter((c) => mineList.some((m) => m.slug === c.slug))) ?? bestFit(list)
      setPicked(best?.slug ?? null)
      if (best) loadMatches(h, best.slug)
    },
    [loadMatches],
  )

  const loadPersona = useCallback(
    (h: string) => {
      current.current = h
      loadingMine.current = h
      const seq = ++mineSeq.current
      setHandle(h)
      setConcerts(null)
      setMatches(null)
      setMine(null)
      if (!STARTERS.includes(h)) {
        getPersona(h).then(
          (p) => {
            if (current.current !== h) return
            if (p) setViewed(p)
            else if (h !== DEFAULT_HANDLE) loadPersona(DEFAULT_HANDLE)
          },
          () => {},
        )
      }
      const mineList = signingIn.current
        .then(() => (getSession()?.handle === h ? myConcerts() : []))
        .catch(() => [])
      Promise.all([listConcerts(h), mineList]).then(
        ([list, mineList]) => {
          if (current.current !== h) return
          loadingMine.current = null
          setConcerts({ handle: h, list })
          if (mineSeq.current === seq) setMine({ handle: h, list: mineList })
          preselect(h, list, mineList)
        },
        () => {
          if (current.current !== h) return
          loadingMine.current = null
          setConcerts({ handle: h, list: [] })
        },
      )
    },
    [preselect],
  )

  const loadPersonas = useCallback(() => {
    setPersonasError(false)
    listPersonas().then(setPersonas, () => setPersonasError(true))
  }, [])

  useEffect(() => {
    if (AS && getSession()?.handle !== AS) signingIn.current = signInAs(AS).catch((e) => console.warn('Login failed', e))
    loadPersonas()
    loadPersona(initial)
  }, [initial, loadPersonas, loadPersona])

  // Latest render's values for the session effect below.
  const latest = useRef({ concerts, going })
  latest.current = { concerts, going }

  const refreshMine = useCallback(
    (h: string, pick: boolean) => {
      const seq = ++mineSeq.current
      myConcerts().then(
        (list) => {
          if (current.current !== h || mineSeq.current !== seq || getSession()?.handle !== h) return
          setMine({ handle: h, list })
          const { concerts: cs, going: g } = latest.current
          if (pick && cs?.handle === h && list.length && !list.some((m) => m.slug === g)) preselect(h, cs.list, list)
        },
        (e) => console.warn('Could not load your concerts', e),
      )
    },
    [preselect],
  )

  const lastSession = useRef(session)
  useEffect(() => {
    const prev = lastSession.current
    lastSession.current = session
    if (prev?.handle === session?.handle) return
    if (!session) {
      mineSeq.current++
      setMine(null)
    } else if (session.handle !== current.current) {
      loadPersona(session.handle)
    } else if (loadingMine.current !== session.handle) {
      refreshMine(session.handle, !sayingHi.current)
    }
  }, [session, loadPersona, refreshMine])

  // Applies a successful join/leave to the screen without a refetch.
  const markGoing = (h: string, slug: string, on: boolean, base?: Mine['list']) => {
    mineSeq.current++
    setConcerts((c) =>
      c?.handle === h
        ? { handle: h, list: c.list.map((x) => (x.slug === slug ? { ...x, attendeeCount: x.attendeeCount + (on ? 1 : -1) } : x)) }
        : c,
    )
    setMine((m) => {
      const list = base ?? (m?.handle === h ? m.list : [])
      return { handle: h, list: on ? [...list, { slug, seeded: false }] : list.filter((x) => x.slug !== slug) }
    })
  }

  const loggedIn = session?.handle === handle
  const mineList = loggedIn && mine?.handle === handle ? mine.list : []

  const onGo = (e: MouseEvent<HTMLButtonElement>) => {
    if (!picked) return
    const h = handle
    const slug = picked
    const key = revealKey(h, slug)
    const write = loggedIn && !mineList.some((m) => m.slug === slug)
    const artist = concertList?.find((c) => c.slug === slug)?.artistName ?? ''
    runWithButton(e.currentTarget, () =>
      cutIn(
        `LOCKED IN · ${artist}`.toUpperCase(),
        (async () => {
          if (write) {
            await joinConcert(slug)
            markGoing(h, slug, true)
          }
          return getMatches(h, slug)
        })(),
      ),
    ).then(
      (list) => {
        if (current.current !== h) return
        setGoing(slug)
        setMatches({ key, status: 'ready', list })
        setArmed(true)
        setPlay((n) => n + 1)
        setSummon((n) => n + 1)
        document.getElementById('lp-match')?.scrollIntoView({ behavior: isReduced() ? 'auto' : 'smooth', block: 'start' })
      },
      (err) => {
        // A failed write leaves the screen as it was; the button shows the error.
        if (write) return console.warn('Could not join the concert', err)
        if (current.current !== h) return
        setGoing(slug)
        setMatches({ key, status: 'error', list: [] })
      },
    )
  }

  const onLeave = (e: MouseEvent<HTMLButtonElement>) => {
    if (!picked) return
    const h = handle
    const slug = picked
    runWithButton(e.currentTarget, () => leaveConcert(slug)).then(
      () => markGoing(h, slug, false),
      (err) => console.warn('Could not leave the concert', err),
    )
  }

  // The popup's "Say hi": log in as the viewed persona and join the shown concert, as needed.
  const onSayHi = async (_match: Match) => {
    const h = handle
    const slug = going
    if (!slug) return
    sayingHi.current = true
    try {
      await signInAs(h)
      const list = await myConcerts()
      if (!list.some((m) => m.slug === slug)) {
        await joinConcert(slug)
        markGoing(h, slug, true, list)
      } else {
        mineSeq.current++
        setMine({ handle: h, list })
      }
    } finally {
      sayingHi.current = false
    }
  }

  // The persona swap lands at the sweep's midpoint (MX-04); logged in, the session change triggers the swap.
  const onSwitch = (h: string) => {
    if (h === handle) return
    if (session) {
      if (youBand.current) sweep(youBand.current)
      signInAs(h).catch((e) => console.warn('Login failed', e))
      return
    }
    let swapped = false
    const swap = () => {
      if (swapped) return
      swapped = true
      loadPersona(h)
    }
    const tl = youBand.current ? sweep(youBand.current) : null
    if (tl && tl.progress() < 1) {
      tl.call(swap, undefined, 'swap')
      tl.eventCallback('onInterrupt', swap)
    } else swap()
  }

  const onProfileChanged = () => {
    const h = current.current
    getPersona(h).then(
      (p) => {
        if (!p || current.current !== h) return
        setViewed(p)
        setPersonas((ps) => ps && ps.map((x) => (x.handle === h ? p : x)))
      },
      () => {},
    )
    loadPersona(h)
  }

  const onReplay = () => {
    if (!matches) return
    resetRevealed(matches.key)
    setPlay((n) => n + 1)
  }

  const onRetry = () => {
    if (going) loadMatches(handle, going)
  }

  const me = (viewed?.handle === handle ? viewed : undefined) ?? personas?.find((p) => p.handle === handle)
  const concertList = concerts?.handle === handle ? concerts.list : null
  const goingConcert = concertList?.find((c) => c.slug === going)
  const pickedMine = mineList.find((m) => m.slug === picked)
  const pickedConcert = concertList?.find((c) => c.slug === picked)
  // The player bar offers Replay once the picked concert's matches are live and nothing is left to save.
  const pickedLive = armed && !!picked && going === picked && matches?.key === revealKey(handle, picked) && matches.status === 'ready'

  useEffect(() => onViewed?.(me), [me, onViewed])

  return (
    <div ref={root} className="lp mx-auto grid w-full grid-cols-1 max-w-[1280px] gap-10 overflow-x-clip px-4 py-6 sm:px-6">
      <div data-fx-enter>
        <Hero />
      </div>

      <section ref={youBand} data-fx-enter className="lp-band" aria-labelledby="lp-you">
        <span className="lp-sweep-clip" aria-hidden>
          <i data-fx-part="sweep" className="lp-sweep" />
        </span>
        <BandHead id="lp-you" side="Side A" title="Your taste" />
        {personasError ? (
          <div role="alert" className="lp-error flex items-center gap-3 text-sm">
            Couldn't load personas.
            <Button variant="ghost" onClick={loadPersonas}>
              Retry
            </Button>
          </div>
        ) : (
          <YouSection personas={personas} me={me} session={session} onSwitch={onSwitch} onProfileChanged={onProfileChanged} />
        )}
      </section>

      <section data-fx-enter className="lp-band" aria-labelledby="lp-concert">
        <BandHead id="lp-concert" side="Side B" title="Pick your show" />
        <ConcertPicker
          concerts={concertList}
          query={query}
          onQuery={setQuery}
          selected={picked}
          onSelect={setPicked}
          going={mineList.map((m) => m.slug)}
          onGo={onGo}
          onLeave={pickedMine && !pickedMine.seeded ? onLeave : undefined}
        />
      </section>

      <section id="lp-match" className="lp-band scroll-mt-14" aria-labelledby="lp-twins">
        {/* data-fx-enter on the head only: the chart slam (MX-08) is the body's entrance. */}
        <BandHead id="lp-twins" side="Side C" title="Your audio twins" enter />
        <MatchReveal
          me={me}
          concert={goingConcert}
          matches={matches}
          armed={armed}
          play={play}
          summon={summon}
          onArm={() => setArmed(true)}
          onRetry={onRetry}
          onReplay={onReplay}
          onSayHi={onSayHi}
        />
      </section>

      <PlayerBar
        concert={pickedConcert}
        matches={pickedLive ? matches : null}
        replay={pickedLive && (!loggedIn || !!pickedMine)}
        onGo={onGo}
        onReplay={onReplay}
      />
    </div>
  )
}

function BandHead({ id, side, title, enter }: { id: string; side: string; title: string; enter?: boolean }) {
  return (
    <header className="lp-band__head" data-fx-enter={enter || undefined}>
      <p className="lp-kicker">{side}</p>
      <h2 id={id} className="lp-band__title">
        <span data-fx-part="slab" className="lp-slab" aria-hidden />
        <span className="relative">{title}</span>
      </h2>
    </header>
  )
}
