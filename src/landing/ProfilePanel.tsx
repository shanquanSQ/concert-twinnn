import { useMemo } from 'react'
import type { Concert, Match, Persona } from '@/lib/types'
import { getChatPreview } from '@/lib/data'
import { Avatar } from '@/ui'
import { ChatPreview } from './ChatPreview'
import { connections } from './format'

type Props = { me: Persona; match: Match; concert: Concert; chatLive: boolean; chatKey: string }

export function ProfilePanel({ me, match, concert, chatLive, chatKey }: Props) {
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

      <ChatPreview key={chatKey} lines={lines} start={chatLive} name={match.displayName} />
    </div>
  )
}
