import type { HTMLAttributes } from 'react'
import { cx } from './cx'

type Props = HTMLAttributes<HTMLSpanElement> & { active?: boolean }

export function Chip({ active = false, className, ...rest }: Props) {
  return (
    <span
      className={cx(
        'inline-flex h-6 items-center rounded-full border px-2.5 text-xs transition-colors',
        active ? 'border-accent/40 bg-accent-soft text-accent' : 'border-line bg-surface-2 text-muted',
        className,
      )}
      {...rest}
    />
  )
}
