import { lazy, Suspense } from 'react'
import { LandingPage } from './landing/LandingPage'

// Dev only: import.meta.env.DEV is false in production builds, so the playground chunk is never referenced there.
const Playground = import.meta.env.DEV ? lazy(() => import('./fx/Playground')) : null

export function App() {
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
      </header>
      <LandingPage />
    </div>
  )
}
