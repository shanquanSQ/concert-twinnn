import { useEffect, useState } from 'react'
import { myConcerts } from '@/lib/data'

/** Whether the logged-in persona is going to `slug`: null while unknown or logged out. Re-checks when `refresh` changes. */
export function useGoing(me: string | null, slug: string | undefined, refresh: unknown): boolean | null {
  const [going, setGoing] = useState<{ id: string; value: boolean } | null>(null)
  const id = me && slug ? `${me}|${slug}` : null

  useEffect(() => {
    if (!id || !slug) return
    let live = true
    myConcerts().then(
      (list) => live && setGoing({ id, value: list.some((c) => c.slug === slug) }),
      () => live && setGoing({ id, value: false }),
    )
    return () => {
      live = false
    }
  }, [id, slug, refresh])

  return going?.id === id ? going.value : null
}
