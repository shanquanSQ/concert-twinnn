import { lazy, Suspense, useState, useSyncExternalStore } from 'react'
import { runWithButton } from '@/fx'
import { Button, Sticker } from '@/ui'
import { LandingPage } from './landing/LandingPage'
import { authAvailable, signInAs, signOut, useSession } from './lib/auth'
import { isMockData, subscribeMockData } from './lib/data'
import type { Persona } from './lib/types'

// Dev only: import.meta.env.DEV is false in production builds, so the playground chunk is never referenced there.
const Playground = import.meta.env.DEV ? lazy(() => import('./fx/Playground')) : null

export function App() {
  const mocked = useSyncExternalStore(subscribeMockData, isMockData)
  const [viewed, setViewed] = useState<Persona>()

  if (Playground && location.pathname === '/fx') {
    return (
      <Suspense fallback={null}>
        <Playground />
      </Suspense>
    )
  }

  return (
    <div className="min-h-dvh bg-bg text-fg">
      <header className="lp-topbar">
        <span className="lp-wordmark">
          CONCERT-<span className="lp-wordmark__twin">TWIN</span>
        </span>
        <div className="ml-auto flex min-w-0 items-center gap-3">
          {mocked && <Sticker className="lp-topbar__mock">Mock data</Sticker>}
          <AuthButton viewed={viewed} />
        </div>
      </header>
      <LandingPage onViewed={setViewed} />
    </div>
  )
}

// Logged out: one click logs in as the viewed persona. Logged in: the viewed persona is the session persona.
function AuthButton({ viewed }: { viewed: Persona | undefined }) {
  const session = useSession()
  if (session) {
    const name = viewed?.handle === session.handle ? viewed.displayName : session.handle
    return (
      <Button key="out" variant="ghost" className="min-w-0" onClick={(e) => runWithButton(e.currentTarget, signOut).catch(() => {})}>
        <span className="truncate">{name} · Log out</span>
      </Button>
    )
  }
  return (
    <Button
      key="in"
      variant="ghost"
      disabled={!authAvailable || !viewed}
      onClick={(e) => viewed && runWithButton(e.currentTarget, () => signInAs(viewed.handle)).catch((err) => console.warn('Login failed', err))}
    >
      Log in as {viewed?.displayName.split(' ')[0] ?? '…'}
    </Button>
  )
}
