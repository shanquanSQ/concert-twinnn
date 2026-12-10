import { lazy, Suspense, useSyncExternalStore } from 'react'
import { LandingPage } from './landing/LandingPage'
import { isMockData, subscribeMockData } from './lib/data'

// Dev only: import.meta.env.DEV is false in production builds, so the playground chunk is never referenced there.
const Playground = import.meta.env.DEV ? lazy(() => import('./fx/Playground')) : null

export function App() {
  const mocked = useSyncExternalStore(subscribeMockData, isMockData)

  if (Playground && location.pathname === '/fx') {
    return (
      <Suspense fallback={null}>
        <Playground />
      </Suspense>
    )
  }

  return (
    <div className="min-h-dvh bg-bg text-fg">
      <header className="sticky top-0 z-10 flex h-12 items-center border-b border-line bg-bg/90 px-5">
        <span className="text-sm font-semibold tracking-tight">
          concert-twin<span className="text-accent">nnn</span>
        </span>
        {mocked && <span className="ml-auto rounded-full border border-line px-2 py-0.5 text-xs text-muted">mock data</span>}
      </header>
      <LandingPage />
    </div>
  )
}
