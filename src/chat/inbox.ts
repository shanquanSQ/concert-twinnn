// Per-tab chat state: one realtime subscription for the logged-in persona, messages by thread, the "new message" strip.
import { useEffect, useSyncExternalStore } from 'react'
import { listThread, listThreads, sendMessage, subscribeInbox, type ChatMessage } from '@/lib/chat'

export type ThreadRef = { concertSlug: string; peer: string }
export type Pending = ThreadRef & { tempId: string; body: string; failed: boolean }
export type ThreadSummary = ThreadRef & { last: ChatMessage }

type State = {
  me: string | null
  byThread: Record<string, ChatMessage[]>
  pending: Pending[]
  threads: ThreadSummary[]
  unread: ThreadRef | null
  open: string | null
}

const empty: State = { me: null, byThread: {}, pending: [], threads: [], unread: null, open: null }
let state = empty
const listeners = new Set<() => void>()

function set(next: Partial<State>) {
  state = { ...state, ...next }
  listeners.forEach((l) => l())
}

export const threadKey = (t: ThreadRef) => `${t.concertSlug}|${t.peer}`

const peerOf = (m: ChatMessage, me: string) => (m.sender === me ? m.recipient : m.sender)

/** Adds rows to their threads, once per id, kept in id order. */
function merge(rows: ChatMessage[]) {
  const me = state.me
  if (!me || !rows.length) return
  const byThread = { ...state.byThread }
  let threads = state.threads
  for (const m of rows) {
    const ref = { concertSlug: m.concertSlug, peer: peerOf(m, me) }
    const key = threadKey(ref)
    const list = byThread[key] ?? []
    if (!list.some((x) => x.id === m.id)) byThread[key] = [...list, m].sort((a, b) => a.id - b.id)
    const prev = threads.find((t) => threadKey(t) === key)
    if (!prev || prev.last.id < m.id) threads = [{ ...ref, last: m }, ...threads.filter((t) => t !== prev)]
  }
  set({ byThread, threads })
}

function receive(m: ChatMessage) {
  if (m.recipient !== state.me) return
  merge([m])
  const ref = { concertSlug: m.concertSlug, peer: m.sender }
  if (state.open !== threadKey(ref)) set({ unread: ref })
}

function start(me: string): () => void {
  set({ ...empty, me })
  listThreads().then(
    (threads) => state.me === me && set({ threads }),
    (error) => console.warn('Could not list chat threads', error),
  )
  const stop = subscribeInbox(me, receive)
  return () => {
    stop()
    if (state.me === me) set(empty)
  }
}

/** Keeps one inbox subscription for the session persona; none while logged out. Mount once. */
export function useInbox(me: string | null) {
  useEffect(() => (me ? start(me) : undefined), [me])
}

export function useChatState(): State {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l)
      return () => listeners.delete(l)
    },
    () => state,
  )
}

export function openThread(ref: ThreadRef | null) {
  const key = ref ? threadKey(ref) : null
  set({ open: key, unread: state.unread && threadKey(state.unread) === key ? null : state.unread })
}

export function clearUnread() {
  if (state.unread) set({ unread: null })
}

export function loadThread(ref: ThreadRef): Promise<void> {
  const me = state.me
  return listThread(ref.concertSlug, ref.peer).then((rows) => {
    if (state.me === me) merge(rows)
  })
}

let tempSeq = 0

/** Optimistic: shows a pending bubble, swaps it for the stored row, or marks it failed (no retry). */
export function send(ref: ThreadRef, body: string) {
  const me = state.me
  const tempId = `t${++tempSeq}`
  set({ pending: [...state.pending, { ...ref, tempId, body, failed: false }] })
  sendMessage(ref.concertSlug, ref.peer, body).then(
    (row) => {
      if (state.me !== me) return
      set({ pending: state.pending.filter((p) => p.tempId !== tempId) })
      merge([row])
    },
    (error) => {
      console.warn('Message not sent', error)
      set({ pending: state.pending.map((p) => (p.tempId === tempId ? { ...p, failed: true } : p)) })
    },
  )
}
