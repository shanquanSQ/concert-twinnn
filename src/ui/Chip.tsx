import type { HTMLAttributes } from 'react'
import { cx } from './cx'

type Props = HTMLAttributes<HTMLSpanElement> & { active?: boolean }

export function Chip({ active = false, className, ...rest }: Props) {
  return (
    <span
      className={cx(
        'inline-flex h-6 items-center rounded-md border px-2 text-xs transition-colors',
        active ? 'border-line-strong bg-surface-2 text-fg' : 'border-line bg-surface-1 text-muted',
        className,
      )}
      {...rest}
    />
  )
}
