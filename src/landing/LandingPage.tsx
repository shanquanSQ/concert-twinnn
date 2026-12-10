import { useCallback, useEffect, useRef, useState, type MouseEvent } from 'react'
import type { Concert, Persona } from '@/lib/types'
import { getMatches, listConcerts, listPersonas } from '@/lib/data'
import { isReduced, resetRevealed, runWithButton, useEnter } from '@/fx'
import { Button } from '@/ui'
import { ConcertPicker } from './ConcertPicker'
import { Hero } from './Hero'
import { MatchReveal, type MatchesState } from './MatchReveal'
import { YouSection } from './YouSection'
import { bestFit, revealKey } from './format'
import './landing.css'

const DEFAULT_HANDLE = 'juno'
// ?autoplay=0 holds the twins anonymous until "I'm going" (presenter-driven demo).
const AUTOPLAY = new URLSearchParams(location.search).get('autoplay') !== '0'

export function LandingPage() {
  const root = useRef<HTMLDivElement>(null)
  const current = useRef(DEFAULT_HANDLE)
  const [personas, setPersonas] = useState<Persona[] | null>(null)
  const [personasError, setPersonasError] = useState(false)
  const [handle, setHandle] = useState(DEFAULT_HANDLE)
  const [concerts, setConcerts] = useState<{ handle: string; list: Concert[] } | null>(null)
  const [query, setQuery] = useState('')
  const [picked, setPicked] = useState<string | null>(null)
  const [going, setGoing] = useState<string | null>(null)
  const [matches, setMatches] = useState<MatchesState | null>(null)
  const [armed, setArmed] = useState(AUTOPLAY)
  const [play, setPlay] = useState(0)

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

  const loadPersona = useCallback(
    (h: string) => {
      current.current = h
      setHandle(h)
      setConcerts(null)
      setMatches(null)
      listConcerts(h).then(
        (list) => {
          if (current.current !== h) return
          setConcerts({ handle: h, list })
          const best = bestFit(list)
          setPicked(best?.slug ?? null)
          if (best) loadMatches(h, best.slug)
        },
        () => {
          if (current.current === h) setConcerts({ handle: h, list: [] })
        },
      )
    },
    [loadMatches],
  )

  const loadPersonas = useCallback(() => {
    setPersonasError(false)
    listPersonas().then(setPersonas, () => setPersonasError(true))
  }, [])

  useEffect(() => {
    loadPersonas()
    loadPersona(DEFAULT_HANDLE)
  }, [loadPersonas, loadPersona])

  const onGo = (e: MouseEvent<HTMLButtonElement>) => {
    if (!picked) return
    const h = handle
    const slug = picked
    const key = revealKey(h, slug)
    runWithButton(e.currentTarget, () => getMatches(h, slug)).then(
      (list) => {
        if (current.current !== h) return
        setGoing(slug)
        setMatches({ key, status: 'ready', list })
        setArmed(true)
        setPlay((n) => n + 1)
        document.getElementById('lp-match')?.scrollIntoView({ behavior: isReduced() ? 'auto' : 'smooth', block: 'start' })
      },
      () => {
        if (current.current !== h) return
        setGoing(slug)
        setMatches({ key, status: 'error', list: [] })
      },
    )
  }

  const onReplay = () => {
    if (!matches) return
    resetRevealed(matches.key)
    setPlay((n) => n + 1)
  }

  const onRetry = () => {
    if (going) loadMatches(handle, going)
  }

  const me = personas?.find((p) => p.handle === handle)
  const concertList = concerts?.handle === handle ? concerts.list : null
  const goingConcert = concertList?.find((c) => c.slug === going)

  return (
    <div ref={root} className="lp mx-auto grid w-full grid-cols-1 max-w-[1280px] gap-6 overflow-x-clip px-4 py-6 sm:px-6">
      <div data-fx-enter>
        <Hero />
      </div>

      <section data-fx-enter className="rounded-lg border border-line bg-surface-1 p-5" aria-labelledby="lp-you">
        <h2 id="lp-you" className="lp-section-title">
          You
        </h2>
        {personasError ? (
          <div role="alert" className="lp-error flex items-center gap-3 text-sm">
            Couldn't load personas.
            <Button variant="ghost" onClick={loadPersonas}>
              Retry
            </Button>
          </div>
        ) : (
          <YouSection personas={personas} me={me} onSwitch={(h) => h !== handle && loadPersona(h)} />
        )}
      </section>

      <section data-fx-enter className="rounded-lg border border-line bg-surface-1 p-5" aria-labelledby="lp-concert">
        <h2 id="lp-concert" className="lp-section-title">
          Your concert
        </h2>
        <ConcertPicker
          concerts={concertList}
          query={query}
          onQuery={setQuery}
          selected={picked}
          onSelect={setPicked}
          onGo={onGo}
        />
      </section>

      <div data-fx-enter>
        <MatchReveal
          me={me}
          concert={goingConcert}
          matches={matches}
          armed={armed}
          play={play}
          onRetry={onRetry}
          onReplay={onReplay}
        />
      </div>
    </div>
  )
}
