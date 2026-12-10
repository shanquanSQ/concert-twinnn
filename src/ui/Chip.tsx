import type { HTMLAttributes } from 'react'
import { cx } from './cx'

type Props = HTMLAttributes<HTMLSpanElement> & { active?: boolean }

export function Chip({ active = false, className, ...rest }: Props) {
  return (
    <span
      className={cx(
        'liner inline-flex h-6 items-center border px-2 transition-colors',
        active ? 'border-fg/60 bg-surface-2 text-fg' : 'border-line-strong text-muted',
        className,
      )}
      {...rest}
    />
  )
}
