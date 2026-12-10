import type { ButtonHTMLAttributes } from 'react'
import { cx } from './cx'

type Props = ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'ghost' }

const variants = {
  primary: 'bg-accent text-accent-fg hover:bg-accent/90',
  ghost: 'border border-line text-fg hover:border-line-strong hover:bg-surface-2',
}

// The label/spinner/check parts and data-fx="press" are the hooks fx (runWithButton, setButtonState) animates.
export function Button({ variant = 'primary', className, children, type = 'button', ...rest }: Props) {
  return (
    <button
      type={type}
      data-fx="press"
      className={cx(
        'relative inline-flex h-9 items-center justify-center rounded-md px-4 text-sm font-medium transition-colors disabled:opacity-50',
        variants[variant],
        className,
      )}
      {...rest}
    >
      <span data-fx-part="label" className="inline-flex items-center gap-2">
        {children}
      </span>
      <span data-fx-part="spinner" aria-hidden className="pointer-events-none invisible absolute inset-0 grid place-items-center">
        <span className="ui-spin block size-4 rounded-full border-2 border-current border-r-transparent" />
      </span>
      <span data-fx-part="check" aria-hidden className="pointer-events-none invisible absolute inset-0 grid place-items-center">
        <svg viewBox="0 0 16 16" className="size-4" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M3 8.5l3.2 3L13 4.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </span>
    </button>
  )
}
