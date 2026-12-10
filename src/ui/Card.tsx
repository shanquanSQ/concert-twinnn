import type { HTMLAttributes } from 'react'
import { cx } from './cx'

type Props = HTMLAttributes<HTMLDivElement> & { level?: 1 | 2 }

/** Hard-cornered panel. Pass `data-offset` for the hard offset block behind it. */
export function Card({ level = 1, className, ...rest }: Props) {
  return (
    <div
      className={cx(
        'border border-line data-[offset]:shadow-md',
        level === 1 ? 'bg-surface-1' : 'bg-surface-2',
        className,
      )}
      {...rest}
    />
  )
}
