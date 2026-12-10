import { useRef } from 'react'
import { D, E, gsap, isReduced, useGSAP } from '@/fx'

// Knob travel = track width 60 - knob 24 - 2 x 4 padding (see .lp-wild__track in css/match.css).
const KNOB_X = 28

export function WildcardToggle({ on, onChange }: { on: boolean; onChange: (on: boolean) => void }) {
  const knob = useRef<HTMLSpanElement>(null)
  const mounted = useRef(false)

  useGSAP(
    () => {
      gsap.to(knob.current, { x: on ? KNOB_X : 0, duration: mounted.current && !isReduced() ? D.base : 0, ease: E.pop })
      mounted.current = true
    },
    { dependencies: [on] },
  )

  return (
    <button type="button" role="switch" aria-checked={on} className="lp-wild" onClick={() => onChange(!on)}>
      <span className="lp-wild__label lp-display">WILDCARD</span>
      <span className="lp-wild__track" aria-hidden>
        <span ref={knob} className="lp-wild__knob" />
      </span>
    </button>
  )
}
