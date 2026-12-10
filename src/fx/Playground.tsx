// Dev-only /fx route: renders every ./playground/*Demo.tsx. Lazy-loaded, so it costs nothing in production.
import { useState, type ComponentType } from 'react'
import { setMotionOverride } from './gsap'

const demos = Object.entries(import.meta.glob<{ default: ComponentType }>('./playground/*Demo.tsx', { eager: true }))
  .map(([path, mod]) => ({ name: path.replace(/^.*\/|Demo\.tsx$/g, ''), Demo: mod.default }))
  .sort((a, b) => a.name.localeCompare(b.name))

export default function Playground() {
  const [motion, setMotion] = useState<'full' | 'reduce'>(() =>
    new URLSearchParams(location.search).get('motion') === 'reduce' ? 'reduce' : 'full',
  )
  // Remount the demos on toggle so they rebuild with the new motion mode.
  const choose = (m: 'full' | 'reduce') => {
    setMotionOverride(m)
    setMotion(m)
  }

  return (
    <main className="mx-auto flex max-w-5xl flex-col gap-6 p-6">
      <header className="flex items-center justify-between">
        <h1 className="text-lg font-semibold">fx playground</h1>
        <div className="flex gap-1 rounded-md border border-line bg-surface-1 p-1 text-sm">
          {(['full', 'reduce'] as const).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => choose(m)}
              className={`rounded px-3 py-1 transition-colors ${motion === m ? 'bg-surface-2 text-fg' : 'text-muted hover:text-fg'}`}
            >
              {m} motion
            </button>
          ))}
        </div>
      </header>
      {demos.length === 0 && <p className="text-muted">No demos yet: add src/fx/playground/*Demo.tsx.</p>}
      <div key={motion} className="flex flex-col gap-6">
        {demos.map(({ name, Demo }) => (
          <section key={name} className="rounded-lg border border-line bg-surface-1 p-4">
            <h2 className="mb-3 text-sm text-muted">{name}</h2>
            <Demo />
          </section>
        ))}
      </div>
    </main>
  )
}
