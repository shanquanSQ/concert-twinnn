// The only import path for the rest of the app: import { ... } from '@/fx'
import './css/core.css'
import './css/motion.css'
import { setupGsap } from './gsap'
import { installMicro } from './micro'

export { gsap, useGSAP, isReduced, setMotionOverride } from './gsap'
export * from './tokens'
export * from './count'
export { setButtonState, runWithButton, pop, shake, show, hide, slideTo, type ButtonState } from './micro'
export * from './enter'
export { heroIntro, slashIn, sweep, stamp, flash, cutIn, popupFx } from './moves'
export { morphBars } from './bars'
export * from './reveal'
export * from './chat'
export * from './perf'

let ready = false

/** Idempotent; call once in main.tsx before createRoot().render(). */
export function initFx(): void {
  if (ready) return
  ready = true
  setupGsap()
  installMicro()
}
