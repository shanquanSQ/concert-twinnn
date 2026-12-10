import { useEffect, useRef, useState, type KeyboardEvent } from 'react'
import type { Concert, Match, Persona } from '@/lib/types'
import { useSession } from '@/lib/auth'
import { clearUnread, useInbox, type ThreadRef } from '@/chat/inbox'
import { InboxStrip, usePeerName } from '@/chat/InboxStrip'
import { LiveChat } from '@/chat/LiveChat'
import { useGoing } from '@/chat/useGoing'
import { isReduced, revealMatches, shake, useGSAP, useInView } from '@/fx'
import { Button, Skeleton } from '@/ui'
import { MatchedPopup } from './MatchedPopup'
import { MatchRowBody, MatchSticker } from './MatchRow'
import { ProfilePanel } from './ProfilePanel'
import { WildcardToggle } from './WildcardToggle'

// The popup never opens on load: only "Find my match" (at once) or "I'm going" (after its cut-in band and this beat) open it.
// Plain timers, not the reveal timeline: GSAP's ticker can stall (background tabs, headless capture).
const POPUP_AFTER_GO_MS = 700

export type MatchesState = { key: string; status: 'loading' | 'ready' | 'error'; list: Match[] }

type Props = {
  me: Persona | undefined
  concert: Concert | undefined
  matches: MatchesState | null
  armed: boolean
  play: number
  /** Bumped by a successful "I'm going": opens the popup for the new run. */
  summon: number
  /** Arms the reveal (autoplay off): "Find my match" before "I'm going". */
  onArm: () => void
  onRetry: () => void
  onReplay: () => void
  /** Logs in as the viewed persona and joins the shown concert if needed. */
  onSayHi: (match: Match) => Promise<void>
}

export function MatchReveal({ me, concert, matches, armed, play, summon, onArm, onRetry, onReplay, onSayHi }: Props) {
  const root = useRef<HTMLElement>(null)
  const errorRef = useRef<HTMLDivElement>(null)
  const fab = useRef<HTMLButtonElement>(null)
  const fromFab = useRef(false)
  const [doneRun, setDoneRun] = useState<string | null>(null)
  const [closedRun, setClosedRun] = useState<string | null>(null)
  const [popupRun, setPopupRun] = useState<string | null>(null)
  const [revealRun, setRevealRun] = useState<string | null>(null)
  const [wantOpen, setWantOpen] = useState(false)
  const [picked, setPicked] = useState<{ key: string; handle: string } | null>(null)
  const [wildcard, setWildcard] = useState(true)
  const [thread, setThread] = useState<ThreadRef | null>(null)
  const [focus, setFocus] = useState<{ handle: string; n: number }>({ handle: '', n: 0 })
  const [joined, setJoined] = useState(0)
  const session = useSession()?.handle ?? null

  const key = matches?.key ?? ''
  const status = matches?.status ?? 'loading'
  const list = matches?.list ?? []
  const twins = list.filter((m) => m.kind === 'twin').sort((a, b) => a.rank - b.rank)
  const opposite = wildcard ? list.find((m) => m.kind === 'opposite') : undefined
  const shown = opposite ? [...twins, opposite] : twins
  const ready = status === 'ready' && list.length > 0
  const live = ready && armed
  const isError = status === 'error'
  const runId = `${key}#${play}`
  // Relay: nothing animates under the popup; the chart reveals once it is in view and no popup is open.
  const popupOpen = live && !!concert && twins.length > 0 && popupRun === runId && closedRun !== runId
  const canReveal = live && !popupOpen
  const inView = useInView(root, { amount: 0.15, once: false })
  const revealing = live && revealRun === runId
  const locked = !revealing

  useInbox(session)
  const going = useGoing(session, concert?.slug, `${key}#${play}#${joined}`)
  const threadName = usePeerName(thread?.peer)

  useEffect(() => {
    if (canReveal && inView && revealRun !== runId) setRevealRun(runId)
  }, [canReveal, inView, revealRun, runId])

  useGSAP(
    () => {
      if (!revealing || !root.current) return
      const run = runId
      revealMatches(root.current, { key, onDone: () => setDoneRun(run) })
    },
    { scope: root, dependencies: [revealing, key, play] },
  )

  const openPopup = (run: string) => {
    setPopupRun(run)
    setClosedRun((c) => (c === run ? null : c))
  }

  // "I'm going" landed: open after a beat (the page is scrolling to the chart meanwhile).
  const lastSummon = useRef(summon)
  useEffect(() => {
    if (summon === lastSummon.current || !live) return
    lastSummon.current = summon
    const run = runId
    const t = setTimeout(() => openPopup(run), isReduced() ? 0 : POPUP_AFTER_GO_MS)
    return () => clearTimeout(t)
  }, [summon, live, runId])

  // "Find my match" pressed before the matches were live (autoplay off): open as soon as they are.
  useEffect(() => {
    if (!wantOpen || !live) return
    setWantOpen(false)
    openPopup(runId)
  }, [wantOpen, live, runId])

  const findMatch = () => {
    fromFab.current = true
    if (live) openPopup(runId)
    else {
      setWantOpen(true)
      if (ready && !armed) onArm()
    }
  }

  useGSAP(
    () => {
      if (isError && errorRef.current) shake(errorRef.current)
    },
    { dependencies: [isError, key] },
  )

  const defaultHandle = twins[0]?.handle ?? opposite?.handle
  const selectedHandle = picked?.key === key && shown.some((m) => m.handle === picked.handle) ? picked.handle : defaultHandle
  const selected = shown.find((m) => m.handle === selectedHandle)
  const select = (m: Match) => {
    setPicked({ key, handle: m.handle })
    setThread(null)
  }

  const join = async (m: Match) => {
    await onSayHi(m)
    setJoined((n) => n + 1)
  }

  const sayHi = async (m: Match) => {
    await join(m)
    select(m)
    setFocus((f) => ({ handle: m.handle, n: f.n + 1 }))
  }

  const openFromInbox = (ref: ThreadRef) => {
    clearUnread()
    const inRail = concert?.slug === ref.concertSlug && revealing && shown.find((m) => m.handle === ref.peer)
    if (inRail) select(inRail)
    else setThread(ref)
  }
  const rowProps = (m: Match) => ({
    role: 'button',
    tabIndex: 0,
    'aria-pressed': m.handle === selectedHandle,
    'data-selected': m.handle === selectedHandle && !locked ? '' : undefined,
    'data-locked': locked ? '' : undefined,
    'data-fx': 'press',
    onClick: () => select(m),
    onKeyDown: (e: KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault()
        select(m)
      }
    },
  })

  const sayHiFromPopup = async () => {
    await sayHi(twins[0])
    root.current?.scrollIntoView({ behavior: isReduced() ? 'auto' : 'smooth', block: 'start' })
  }

  return (
    <div id="lp-match" className="relative grid scroll-mt-14 gap-3">
      <InboxStrip onOpen={openFromInbox} />
      <section ref={root} data-fx-reveal className="lp-reveal lp-chart scroll-mt-14">
        <aside data-fx-part="rail" className="lp-rail">
          <header data-fx-part="rail-head" className="lp-rail__head">
            <div className="min-w-0">
              <p className="lp-label">Matched audio twin</p>
              <h2 className="lp-rail__title lp-display">
                <i data-fx-part="slab" className="lp-rail__slab" aria-hidden />
                <span className="relative">Your audio twins at {concert?.artistName ?? '…'}</span>
              </h2>
            </div>
            <div className="lp-rail__tools">
              <WildcardToggle on={wildcard} onChange={setWildcard} />
              {live && (
                <Button variant="ghost" onClick={onReplay}>
                  Replay
                </Button>
              )}
            </div>
          </header>

          {status === 'loading' && <RailSkeleton />}

          {isError && (
            <div ref={errorRef} role="alert" className="lp-error grid gap-2 text-sm">
              <p>Couldn't load your twins for this show.</p>
              <Button variant="ghost" onClick={onRetry}>
                Retry
              </Button>
            </div>
          )}

          {status === 'ready' && list.length === 0 && (
            <p className="text-sm text-muted">No twins at this show yet. Try another concert.</p>
          )}

          {twins.length > 0 && (
            <ol className="lp-tracklist">
              {twins.map((m) => (
                <li
                  key={m.handle}
                  data-fx-match="twin"
                  data-rank={m.rank}
                  className={m.rank === 1 ? 'lp-row lp-row--featured' : 'lp-row'}
                  {...rowProps(m)}
                >
                  {m.rank === 1 && (
                    <>
                      <i data-fx-part="glow" className="lp-glow" aria-hidden />
                      <i data-fx-part="flash" className="lp-flash" aria-hidden />
                      <span className="lp-row__sticker">
                        <MatchSticker kind="twin">Twin</MatchSticker>
                      </span>
                    </>
                  )}
                  <MatchRowBody match={m} locked={locked} />
                </li>
              ))}
            </ol>
          )}

          {opposite && (
            <>
              <div data-fx-part="wild-label" className="lp-label lp-bside-label">
                B-side · your audio opposite
              </div>
              <div key={opposite.handle} data-fx-match="opposite" data-rank={opposite.rank} className="lp-opposite" {...rowProps(opposite)}>
                <div className="fx-flip">
                  <div className="fx-flip__inner" data-fx-part="flip">
                    <div className="fx-flip__face fx-flip__face--profile lp-bside">
                      <i data-fx-part="flash" className="lp-flash" aria-hidden />
                      <span className="lp-row__sticker">
                        <MatchSticker kind="opposite">Wildcard</MatchSticker>
                      </span>
                      <MatchRowBody match={opposite} locked={locked} />
                    </div>
                    <div className="fx-flip__face fx-flip__face--cover lp-cover lp-display" aria-hidden="true">
                      ?
                    </div>
                  </div>
                </div>
              </div>
            </>
          )}
        </aside>

        <article data-fx-part="panel" className="lp-release-wrap">
          <i data-fx-part="cover-slab" className="lp-cover-slab" aria-hidden />
          {session && thread ? (
            <LiveChat
              key={`${thread.concertSlug}|${thread.peer}`}
              concertSlug={thread.concertSlug}
              peer={thread.peer}
              name={threadName}
              focus={1}
              onBack={() => setThread(null)}
            />
          ) : (
            <>
              {status === 'loading' && <PanelSkeleton />}
              {ready && locked && (
                <div className="grid h-full place-content-center gap-2 py-10 text-center">
                  <p className="lp-display text-3xl">{shown.length} people with your taste are going.</p>
                  <p className="text-sm text-muted">
                    {live ? 'Your matches unlock in a moment.' : 'They stay anonymous until you press "I\'m going".'}
                  </p>
                </div>
              )}
              {!locked && me && concert && selected && (
                <ProfilePanel
                  me={me}
                  match={selected}
                  concert={concert}
                  chatLive={doneRun === runId}
                  chatKey={`${runId}:${selected.handle}`}
                  session={session}
                  going={going}
                  onJoin={() => join(selected)}
                  focusChat={focus.handle === selected.handle ? focus.n : 0}
                />
              )}
            </>
          )}
        </article>
      </section>
      <Button ref={fab} className="lp-fab" onClick={findMatch} disabled={!ready} aria-haspopup="dialog">
        Find my match
      </Button>
      {popupOpen && concert && (
        <MatchedPopup
          twin={twins[0]}
          opposite={opposite}
          artist={concert.artistName}
          onSayHi={sayHiFromPopup}
          onClose={() => {
            setClosedRun(runId)
            // Opened from the sticky button: give focus back to it.
            if (fromFab.current) fab.current?.focus({ preventScroll: true })
            fromFab.current = false
          }}
        />
      )}
    </div>
  )
}

function RailSkeleton() {
  return (
    <div className="grid gap-2" aria-busy="true" aria-label="Loading twins">
      {[0, 1, 2, 3, 4].map((i) => (
        <Skeleton key={i} className="h-[76px] w-full" />
      ))}
    </div>
  )
}

function PanelSkeleton() {
  return (
    <div className="grid gap-4" aria-busy="true">
      <div className="flex items-center gap-4">
        <Skeleton className="size-24" />
        <Skeleton className="h-6 w-48" />
      </div>
      <Skeleton className="h-24 w-full" />
      <Skeleton className="h-40 w-full" />
    </div>
  )
}
