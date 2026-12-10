import type { InputHTMLAttributes } from 'react'
import { cx } from './cx'

export function Input({ className, ...rest }: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      className={cx(
        'h-10 w-full rounded-full border border-line bg-surface-1 px-4 text-sm text-fg placeholder:text-faint transition-colors hover:border-line-strong focus:border-accent focus:outline-none',
        className,
      )}
      {...rest}
    />
  )
}
