export const D = {            // seconds
  press: 0.08,                // pointer-down
  exit: 0.10,                 // route exit, small hides
  fast: 0.14,                 // hover, dropdown, label swaps
  base: 0.24,                 // default enter for small things (also gsap default)
  slow: 0.42,                 // section/page entrance, hero rows
  morph: 0.8,                 // taste bars re-sync
  hero: 0.7,                  // wildcard flip
  count: 0.6,                 // count-up (0.9 for twin #1)
} as const

export const E = {
  out: 'power3.out',          // default: every entrance
  in: 'power2.in',            // every exit
  inOut: 'power3.inOut',      // moves/morphs that start and end on screen (flip, settle, bars)
  expo: 'expo.out',           // hero emphasis (twin #1, first bar draw)
  pop: 'back.out(1.7)',       // release, check mark, badges
  count: 'power2.out',        // numbers
  none: 'none',
} as const

export const S = { tight: 0.03, base: 0.05, hero: 0.22 } as const   // stagger "each", seconds
export const DIST = { xs: 4, sm: 8, md: 12, lg: 24 } as const       // px
export const SCALE = { press: 0.97, pressLg: 0.985, pop: 1.06 } as const
