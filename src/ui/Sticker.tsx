import type { ReactNode } from 'react'
import { cx } from './cx'

type Props = { children: ReactNode; tone?: 'signal' | 'wild'; className?: string }

/** Small rotated display label: "TWIN", "WILDCARD", "94% FIT". */
export function Sticker({ children, tone = 'signal', className }: Props) {
  return (
    <span
      className={cx(
        'inline-block -rotate-4 px-1.5 py-0.5 font-display text-sm leading-none tracking-wide whitespace-nowrap uppercase',
        tone === 'signal' ? 'bg-accent text-accent-fg' : 'bg-wild text-wild-fg',
        className,
      )}
    >
      {children}
    </span>
  )
}
