import { useEffect, useState } from 'react'
import { getPersona } from '@/lib/data'
import { threadKey, useChatState, type ThreadRef } from './inbox'

const names = new Map<string, Promise<string>>()

function peerName(handle: string): Promise<string> {
  let name = names.get(handle)
  if (!name) {
    name = getPersona(handle).then(
      (p) => p?.displayName ?? handle,
      () => handle,
    )
    names.set(handle, name)
  }
  return name
}

export function usePeerName(handle: string | undefined): string {
  const [name, setName] = useState<{ handle: string; name: string } | null>(null)
  useEffect(() => {
    if (!handle) return
    let live = true
    peerName(handle).then((n) => live && setName({ handle, name: n }))
    return () => {
      live = false
    }
  }, [handle])
  return name && name.handle === handle ? name.name : (handle ?? '')
}

/** "New message from <name>" plus the threads with history. Renders nothing while logged out or with no threads. */
export function InboxStrip({ onOpen }: { onOpen: (ref: ThreadRef) => void }) {
  const { me, unread, threads, open } = useChatState()
  if (!me || (!unread && !threads.length)) return null
  return (
    <div className="grid gap-2">
      {unread && <UnreadButton thread={unread} onOpen={onOpen} />}
      {threads.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="lp-label">Chats</span>
          {threads.map((t) => (
            <ThreadChip key={threadKey(t)} thread={t} active={open === threadKey(t)} onOpen={onOpen} />
          ))}
        </div>
      )}
    </div>
  )
}

function UnreadButton({ thread, onOpen }: { thread: ThreadRef; onOpen: (ref: ThreadRef) => void }) {
  const name = usePeerName(thread.peer)
  return (
    <button type="button" role="status" className="lp-row text-left text-sm font-medium" data-fx="press" onClick={() => onOpen(thread)}>
      New message from {name}
    </button>
  )
}

function ThreadChip({ thread, active, onOpen }: { thread: ThreadRef; active: boolean; onOpen: (ref: ThreadRef) => void }) {
  const name = usePeerName(thread.peer)
  return (
    <button
      type="button"
      className="lp-preview-tag"
      aria-pressed={active}
      title={`${name} · ${thread.concertSlug}`}
      onClick={() => onOpen({ concertSlug: thread.concertSlug, peer: thread.peer })}
    >
      {name}
    </button>
  )
}
