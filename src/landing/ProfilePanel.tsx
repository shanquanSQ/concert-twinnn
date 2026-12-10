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
    <div className="grid gap-5">
      <div className="flex items-center gap-4">
        <Avatar handle={match.handle} name={match.displayName} size={64} src={match.avatarUrl} />
        <div className="min-w-0">
          <p className="lp-label">{match.kind === 'twin' ? `Audio twin #${match.rank}` : 'Your audio opposite'}</p>
          <h3 className="truncate text-xl font-semibold">{match.displayName}</h3>
          <p className="text-sm text-muted">
            {match.matchPct}% match · going to {concert.artistName}
          </p>
        </div>
      </div>

      <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {facts.map(([k, v]) => (
          <div key={k} className="lp-fact">
            <dt className="lp-label">{k}</dt>
            <dd className="font-medium">{v}</dd>
          </div>
        ))}
      </dl>

      <div>
        <h4 className="lp-label mb-2">How we're connected</h4>
        <ul className="grid gap-1.5 text-sm">
          {connections(me, match).map((line) => (
            <li key={line} className="lp-connection">
              {line}
            </li>
          ))}
        </ul>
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
