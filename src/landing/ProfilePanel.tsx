import { useMemo, type MouseEvent } from 'react'
import type { Concert, Match, Persona } from '@/lib/types'
import { getChatPreview } from '@/lib/data'
import { LiveChat } from '@/chat/LiveChat'
import { runWithButton } from '@/fx'
import { Avatar, Button, Skeleton } from '@/ui'
import { ChatPreview } from './ChatPreview'
import { connections } from './format'

type Props = {
  me: Persona
  match: Match
  concert: Concert
  chatLive: boolean
  chatKey: string
  /** Logged-in persona; null shows the scripted preview. */
  session: string | null
  /** Whether the session persona is going to `concert` (null while unknown). */
  going: boolean | null
  onJoin: () => Promise<void>
  focusChat: number
}

export function ProfilePanel({ me, match, concert, chatLive, chatKey, session, going, onJoin, focusChat }: Props) {
  const lines = useMemo(() => getChatPreview(match, concert), [match, concert])
  const facts: [string, string][] = [
    ['Located close to', match.city],
    ['Age', String(match.age)],
    ['Star sign', match.starSign],
    ['Usually listens', match.listensAt],
    ['Joined', String(match.joinedYear)],
  ]

  return (
    <div className="lp-release">
      <div className="lp-release__head">
        <span className="lp-sleeve lp-release__sleeve">
          <Avatar handle={match.handle} name={match.displayName} size={160} src={match.avatarUrl} />
        </span>
        <div className="min-w-0">
          <h3 className="lp-display lp-release__name">{match.displayName}</h3>
          <p className="lp-label lp-release__line">
            {match.kind === 'twin' ? `Audio twin #${match.rank}` : 'Your audio opposite'} · {match.matchPct}% match · going to{' '}
            {concert.artistName}
          </p>
        </div>
      </div>

      <dl className="lp-credits">
        {facts.map(([k, v]) => (
          <div key={k} className="lp-credits__row">
            <dt>{k}</dt>
            <i aria-hidden className="lp-credits__leader" />
            <dd>{v}</dd>
          </div>
        ))}
      </dl>

      <div>
        <h4 className="lp-label mb-2">How we're connected</h4>
        <ol className="lp-notes">
          {connections(me, match).map((line) => (
            <li key={line} className="lp-connection">
              {line}
            </li>
          ))}
        </ol>
      </div>

      {!session ? (
        <ChatPreview key={chatKey} lines={lines} start={chatLive} name={match.displayName} />
      ) : going ? (
        <LiveChat concertSlug={concert.slug} peer={match.handle} name={match.displayName} focus={focusChat} />
      ) : going === false ? (
        <div className="lp-chat flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-muted">Go to {concert.artistName} to chat with {match.displayName}.</p>
          <Button onClick={(e: MouseEvent<HTMLButtonElement>) => runWithButton(e.currentTarget, onJoin).catch(() => {})}>
            I'm going
          </Button>
        </div>
      ) : (
        <Skeleton className="h-40 w-full" />
      )}
    </div>
  )
}
