import { gsap } from './gsap'

// DEV only: logs `[fx] <name> <ms> frames=<n> worst=<ms> over25ms=<n>` when the animation completes,
// and re-dispatches the line as a window 'fx:perf' event so the playground can show it.
export function fxPerf<T extends gsap.core.Animation>(anim: T, name: string): T {
  if (!import.meta.env.DEV) return anim
  const t0 = performance.now()
  let last = t0
  let frames = 0
  let worst = 0
  let over = 0
  const tick = () => {
    const now = performance.now()
    const dt = now - last
    last = now
    frames++
    if (dt > worst) worst = dt
    if (dt > 25) over++
    if (anim.progress() >= 1) {
      gsap.ticker.remove(tick)
      const line = `[fx] ${name} ${Math.round(now - t0)}ms frames=${frames} worst=${worst.toFixed(1)}ms over25ms=${over}`
      console.info(line)
      window.dispatchEvent(new CustomEvent('fx:perf', { detail: line }))
    } else if (!anim.parent) {
      gsap.ticker.remove(tick)
    }
  }
  gsap.ticker.add(tick)
  return anim
}
