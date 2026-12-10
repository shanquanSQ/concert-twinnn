import { useEffect, useMemo, useState } from 'react'
import { loadThread, openThread, send, threadKey, useChatState, type ThreadRef } from './inbox'

export type ThreadBubble = { key: string; own: boolean; body: string; status: 'sent' | 'pending' | 'failed' }

export const MAX_MESSAGE = 500

/** One open thread: history, live messages, optimistic own messages and send. Markup-free so a restyle can swap the view. */
export function useThread(concertSlug: string, peer: string) {
  const ref = useMemo<ThreadRef>(() => ({ concertSlug, peer }), [concertSlug, peer])
  const key = threadKey(ref)
  const { me, byThread, pending } = useChatState()
  const [loaded, setLoaded] = useState<{ key: string; error: boolean } | null>(null)

  useEffect(() => {
    openThread(ref)
    loadThread(ref).then(
      () => setLoaded({ key, error: false }),
      () => setLoaded({ key, error: true }),
    )
    return () => openThread(null)
  }, [ref, key, me])

  const bubbles = useMemo<ThreadBubble[]>(
    () => [
      ...(byThread[key] ?? []).map((m) => ({ key: `m${m.id}`, own: m.sender === me, body: m.body, status: 'sent' as const })),
      ...pending
        .filter((p) => threadKey(p) === key)
        .map((p) => ({ key: p.tempId, own: true, body: p.body, status: p.failed ? ('failed' as const) : ('pending' as const) })),
    ],
    [byThread, pending, key, me],
  )

  const status = loaded?.key !== key ? 'loading' : loaded.error ? 'error' : 'ready'

  return {
    key,
    status,
    bubbles,
    send: (body: string) => {
      const text = body.trim()
      if (!text || text.length > MAX_MESSAGE) return false
      send(ref, text)
      return true
    },
  } as const
}
