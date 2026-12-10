import { createClient } from 'npm:@supabase/supabase-js@2'
import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors'
import { tasteVector, topGenres } from '../../../scripts/taste.ts'

const DOMAIN = '@concert-twinnnn.test'
const ON_REPEAT_WEIGHT = 7.5

// Service role: clients have no write access to personas.
const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, {
  auth: { persistSession: false },
})

const reply = (status: number, body: unknown) => Response.json(body, { status, headers: corsHeaders })

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })

  const token = req.headers.get('Authorization')?.replace(/^Bearer /i, '')
  const email = token ? (await admin.auth.getUser(token)).data.user?.email : undefined
  if (!email?.endsWith(DOMAIN)) return reply(401, { error: 'Not a demo user' })
  const handle = email.slice(0, -DOMAIN.length)

  const onRepeat: unknown = (await req.json().catch(() => null))?.on_repeat
  if (onRepeat !== null && typeof onRepeat !== 'string') return reply(400, { error: 'on_repeat must be an artist name or null' })

  const me = await admin.from('personas').select('top_artists').eq('handle', handle).maybeSingle()
  if (me.error) return reply(500, { error: me.error.message })
  if (!me.data) return reply(401, { error: 'Not a demo user' })

  const top: string[] = me.data.top_artists
  const names = onRepeat === null ? top : [...top, onRepeat]
  const artists = await admin.from('artists').select('name, embedding').in('name', names)
  if (artists.error) return reply(500, { error: artists.error.message })
  // pgvector columns arrive as "[...]" strings.
  const vectors = new Map<string, number[]>(artists.data.map((a) => [a.name, JSON.parse(a.embedding)]))
  if (onRepeat !== null && !vectors.has(onRepeat)) return reply(400, { error: 'Unknown artist' })

  // Same weights and rounding as scripts/gen-mock.ts, so on_repeat: null restores the seeded vector.
  const weights = [...top.map((_, i) => 5 - i), ON_REPEAT_WEIGHT]
  const embedding = tasteVector(names.map((n) => vectors.get(n)!), weights).map((x) => Number(x.toFixed(6)))
  const result = { embedding, top_genres: topGenres(embedding), on_repeat: onRepeat, synced_at: new Date().toISOString() }

  const saved = await admin.from('personas').update({ ...result, embedding: JSON.stringify(embedding) }).eq('handle', handle)
  if (saved.error) return reply(500, { error: saved.error.message })
  return reply(200, result)
})
