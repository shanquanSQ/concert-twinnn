// 1:1 chat between personas going to the same concert. RLS on public.messages decides who may send and read.
import type { SupabaseClient } from '@supabase/supabase-js'
import { getSession } from './auth'
import { loadSupabase } from './supabase'

export type ChatMessage = { id: number; concertSlug: string; sender: string; recipient: string; body: string; createdAt: string }

type MessageRow = { id: number; concert_slug: string; sender: string; recipient: string; body: string; created_at: string }

const toMessage = (r: MessageRow): ChatMessage => ({
  id: r.id,
  concertSlug: r.concert_slug,
  sender: r.sender,
  recipient: r.recipient,
  body: r.body,
  createdAt: r.created_at,
})

function db(): Promise<SupabaseClient> {
  if (!loadSupabase) return Promise.reject(new Error('Supabase is not configured'))
  return loadSupabase()
}

/** Both directions of my thread with `peer` at one concert, oldest first. */
export async function listThread(concertSlug: string, peer: string): Promise<ChatMessage[]> {
  const { data, error } = await (await db())
    .from('messages')
    .select('*')
    .eq('concert_slug', concertSlug)
    .or(`sender.eq.${peer},recipient.eq.${peer}`)
    .order('id')
  if (error) throw error
  return (data as MessageRow[]).map(toMessage)
}

/** Every thread I have messages in, newest first. */
export async function listThreads(): Promise<{ concertSlug: string; peer: string; last: ChatMessage }[]> {
  const me = getSession()?.handle
  if (!me) return []
  const { data, error } = await (await db()).from('messages').select('*').order('id', { ascending: false }).limit(500)
  if (error) throw error
  const threads = new Map<string, { concertSlug: string; peer: string; last: ChatMessage }>()
  for (const m of (data as MessageRow[]).map(toMessage)) {
    const peer = m.sender === me ? m.recipient : m.sender
    const key = `${m.concertSlug}|${peer}`
    if (!threads.has(key)) threads.set(key, { concertSlug: m.concertSlug, peer, last: m })
  }
  return [...threads.values()]
}

export async function sendMessage(concertSlug: string, peer: string, body: string): Promise<ChatMessage> {
  const { data, error } = await (await db())
    .from('messages')
    .insert({ concert_slug: concertSlug, recipient: peer, body })
    .select()
    .single()
  if (error) throw error
  return toMessage(data as MessageRow)
}

let channelSeq = 0

/** Realtime INSERTs addressed to `me`. Returns the unsubscribe; safe to call before the client has loaded. */
export function subscribeInbox(me: string, onMessage: (m: ChatMessage) => void): () => void {
  let stopped = false
  let stop = () => {}
  db().then(
    (client) => {
      if (stopped) return
      const channel = client
        .channel(`inbox:${me}:${++channelSeq}`)
        .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'messages', filter: `recipient=eq.${me}` }, (payload) =>
          onMessage(toMessage(payload.new as MessageRow)),
        )
        .subscribe()
      stop = () => void client.removeChannel(channel)
    },
    (error) => console.warn('Chat inbox unavailable', error),
  )
  return () => {
    stopped = true
    stop()
  }
}
