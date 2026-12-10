import { cx } from './cx'

type Props = { handle: string; name?: string; size?: number; className?: string }

function hash(s: string): number {
  let h = 2166136261
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619)
  return h >>> 0
}

function initials(handle: string, name?: string): string {
  const words = (name ?? handle).trim().split(/\s+/)
  const chars = words.length > 1 ? words[0][0] + words[words.length - 1][0] : words[0].slice(0, 2)
  return chars.toUpperCase()
}

/** Deterministic gradient + initials from the handle: no image, no network. */
export function Avatar({ handle, name, size = 40, className }: Props) {
  const h = hash(handle)
  const a = h % 360
  const b = (a + 40 + ((h >> 9) % 80)) % 360
  return (
    <span
      aria-hidden
      className={cx('inline-grid shrink-0 place-items-center rounded-full font-semibold text-white/90 select-none', className)}
      style={{
        width: size,
        height: size,
        fontSize: size * 0.36,
        backgroundImage: `linear-gradient(135deg, hsl(${a} 70% 45%), hsl(${b} 75% 30%))`,
      }}
    >
      {initials(handle, name)}
    </span>
  )
}
