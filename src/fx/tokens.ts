export const D = {            // seconds
  press: 0.08,                // pointer-down
  exit: 0.10,                 // route exit, small hides
  fast: 0.14,                 // hover, dropdown, label swaps
  base: 0.24,                 // default enter for small things (also gsap default)
  slow: 0.42,                 // section/page entrance, hero rows
  morph: 0.8,                 // taste bars re-sync
  hero: 0.55,                 // wildcard flip
  count: 0.6,                 // count-up (0.9 for twin #1)
  snap: 0.12,                 // slab wipes, rules drawing
  cut: 0.2,                   // cut-in band, short slides
  slam: 0.28,                 // overshooting landings
  wipe: 0.36,                 // shutters and sweeps crossing a panel
} as const

export const E = {
  out: 'power3.out',          // default: every entrance
  in: 'power2.in',            // every exit
  inOut: 'power3.inOut',      // moves/morphs that start and end on screen (flip, settle, bars)
  expo: 'expo.out',           // hero emphasis (twin #1, first bar draw)
  pop: 'back.out(1.7)',       // release, check mark, badges
  count: 'power2.out',        // numbers
  none: 'none',
  slam: 'back.out(2.2)',      // landings with overshoot
  cut: 'expo.out',            // hard cut-ins
  wipe: 'power4.inOut',       // slabs crossing the screen
  snap: 'power4.out',         // slab and rule draws
  step: 'steps(1)',           // flash colour steps
} as const

export const S = { tight: 0.03, base: 0.05, hero: 0.22, slam: 0.055 } as const   // stagger "each", seconds
export const DIST = { xs: 4, sm: 8, md: 12, lg: 24 } as const       // px
export const SCALE = { press: 0.96, pressLg: 0.985, pop: 1.06 } as const
export const SLANT = -8                                              // degrees; matches the CSS --slant
