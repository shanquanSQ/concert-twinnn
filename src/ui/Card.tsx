import type { HTMLAttributes } from 'react'
import { cx } from './cx'

type Props = HTMLAttributes<HTMLDivElement> & { level?: 1 | 2 }

export function Card({ level = 1, className, ...rest }: Props) {
  return (
    <div
      className={cx('rounded-lg border border-line', level === 1 ? 'bg-surface-1' : 'bg-surface-2', className)}
      {...rest}
    />
  )
}
