import { cx } from './cx'

export function Skeleton({ className }: { className?: string }) {
  return <span aria-hidden className={cx('ui-pulse block rounded-md bg-surface-2', className)} />
}
