import { useEffect, useRef, useState, type KeyboardEvent } from 'react'
import type { Concert, Match, Persona } from '@/lib/types'
import { useSession } from '@/lib/auth'
import { clearUnread, useInbox, type ThreadRef } from '@/chat/inbox'
import { InboxStrip, usePeerName } from '@/chat/InboxStrip'
import { LiveChat } from '@/chat/LiveChat'
import { useGoing } from '@/chat/useGoing'
import { isReduced, revealMatches, shake, useGSAP } from '@/fx'
import { Button, Skeleton } from '@/ui'
import { MatchedPopup } from './MatchedPopup'
import { MatchRowBody } from './MatchRow'
import { ProfilePanel } from './ProfilePanel'
import { WildcardToggle } from './WildcardToggle'

// The popup opens on a plain timer, not when the reveal timeline ends: GSAP's ticker can stall (background tabs, headless capture) and the owner wants it up within 1 s.
const POPUP_AT_MS = 700

export type MatchesState = { key: string; status: 'loading' | 'ready' | 'error'; list: Match[] }

type Props = {
  me: Persona | undefined
  concert: Concert | undefined
  matches: MatchesState | null
  armed: boolean
  play: number
  onRetry: () => void
  onReplay: () => void
  /** Logs in as the viewed persona and joins the shown concert if needed. */
  onSayHi: (match: Match) => Promise<void>
}

export function MatchReveal({ me, concert, matches, armed, play, onRetry, onReplay, onSayHi }: Props) {
  const root = useRef<HTMLElement>(null)
  const errorRef = useRef<HTMLDivElement>(null)
  const [doneRun, setDoneRun] = useState<string | null>(null)
  const [closedRun, setClosedRun] = useState<string | null>(null)
  const [popupRun, setPopupRun] = useState<string | null>(null)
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
  const locked = !live
  const isError = status === 'error'
  const runId = `${key}#${play}`

  useInbox(session)
  const going = useGoing(session, concert?.slug, `${key}#${play}#${joined}`)
  const threadName = usePeerName(thread?.peer)

  useGSAP(
    () => {
      if (!live || !root.current) return
      const run = runId
      revealMatches(root.current, { key, onDone: () => setDoneRun(run) })
    },
    { scope: root, dependencies: [live, key, play] },
  )

  useEffect(() => {
    if (!live) return
    const run = runId
    const wait = isReduced() ? 0 : play === 0 ? POPUP_AT_MS - performance.now() : POPUP_AT_MS
    const t = setTimeout(() => setPopupRun(run), Math.max(0, wait))
    return () => clearTimeout(t)
  }, [live, runId, play])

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
    const inRail = concert?.slug === ref.concertSlug && live && shown.find((m) => m.handle === ref.peer)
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

  const showPopup = live && popupRun === runId && closedRun !== runId && twins.length > 0

  return (
    <div id="lp-match" className="relative grid scroll-mt-14 gap-3">
      <InboxStrip onOpen={openFromInbox} />
      <section ref={root} data-fx-reveal className="lp-reveal grid gap-4 lg:grid-cols-[340px_1fr]">
        <aside data-fx-part="rail" className="rounded-lg border border-line bg-surface-1 grid content-start gap-3 p-4">
          <header data-fx-part="rail-head" className="flex items-start justify-between gap-3">
            <div>
              <p className="lp-label">Matched audio twin</p>
              <h2 className="text-lg font-semibold leading-snug">
                Your audio twins at {concert?.artistName ?? '…'}
              </h2>
            </div>
            {live && (
              <Button variant="ghost" onClick={onReplay}>
                Replay
              </Button>
            )}
          </header>

          <WildcardToggle on={wildcard} onChange={setWildcard} />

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
            <ol className="grid gap-2">
              {twins.map((m) => (
                <li key={m.handle} data-fx-match="twin" data-rank={m.rank} className="lp-row" {...rowProps(m)}>
                  {m.rank === 1 && <i data-fx-part="glow" className="lp-glow" aria-hidden />}
                  <MatchRowBody match={m} locked={locked} />
                </li>
              ))}
            </ol>
          )}

          {opposite && (
            <>
              <div data-fx-part="wild-label" className="lp-label mt-2">
                Wildcard - your audio opposite
              </div>
              <div key={opposite.handle} data-fx-match="opposite" data-rank={opposite.rank} className="lp-opposite" {...rowProps(opposite)}>
                <div className="fx-flip">
                  <div className="fx-flip__inner" data-fx-part="flip">
                    <div className="fx-flip__face fx-flip__face--profile lp-row lp-row--face">
                      <MatchRowBody match={opposite} locked={locked} />
                    </div>
                    <div className="fx-flip__face fx-flip__face--cover lp-cover" aria-hidden="true">
                      ?
                    </div>
                  </div>
                </div>
              </div>
            </>
          )}
        </aside>

        <article data-fx-part="panel" className="rounded-lg border border-line bg-surface-1 p-5">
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
              <p className="text-lg font-semibold">{shown.length} people with your taste are going.</p>
              <p className="text-sm text-muted">They stay anonymous until you press "I'm going".</p>
            </div>
          )}
          {live && me && concert && selected && (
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
      {showPopup && concert && (
        <MatchedPopup
          twin={twins[0]}
          opposite={opposite}
          artist={concert.artistName}
          onSayHi={() => sayHi(twins[0])}
          onClose={() => setClosedRun(runId)}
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
        <Skeleton className="size-16 rounded-full" />
        <Skeleton className="h-6 w-48" />
      </div>
      <Skeleton className="h-24 w-full" />
      <Skeleton className="h-40 w-full" />
    </div>
  )
}
