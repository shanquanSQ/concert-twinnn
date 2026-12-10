// STUB (fx seed): final signatures, no motion. #8 replaces the bodies.
import { gsap } from './gsap'

export type ButtonState = 'idle' | 'loading' | 'success' | 'error'

export function setButtonState(_btn: HTMLElement, _state: ButtonState): gsap.core.Timeline {
  return gsap.timeline()
}

export function runWithButton<T>(
  _btn: HTMLElement,
  action: () => Promise<T>,
  _opts?: { spinnerDelay?: number; successHold?: number },
): Promise<T> {
  return action()
}

export function pop(_el: Element, _scale?: number): gsap.core.Tween {
  return gsap.to({}, { duration: 0 })
}

export function shake(_el: Element): gsap.core.Tween {
  return gsap.to({}, { duration: 0 })
}

export function show(_el: Element, _opts?: { y?: number; duration?: number }): gsap.core.Tween {
  return gsap.to({}, { duration: 0 })
}

export function hide(_el: Element, _opts?: { y?: number }): gsap.core.Tween {
  return gsap.to({}, { duration: 0 })
}

export function slideTo(_indicator: HTMLElement, _target: HTMLElement, _axis?: 'x' | 'y'): gsap.core.Tween {
  return gsap.to({}, { duration: 0 })
}

export function installMicro(): void {}
