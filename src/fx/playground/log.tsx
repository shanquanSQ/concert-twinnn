// Shared bits for the playground demos (not a demo itself: the glob only picks *Demo.tsx).
import { useEffect, useState, type ReactNode } from 'react'

const PROPS = ['transform', 'opacity', 'visibility', 'clip-path', 'will-change']

/** Lines from fxPerf whose name starts with `prefix`, plus a manual `say`. */
export function useFxLog(prefix: string): { lines: string[]; say: (line: string) => void } {
  const [lines, setLines] = useState<string[]>([])
  const say = (line: string) => setLines((l) => [line, ...l].slice(0, 5))
  useEffect(() => {
    const on = (e: Event) => {
      const line = (e as CustomEvent<string>).detail
      if (line.startsWith(`[fx] ${prefix}`)) say(line)
    }
    window.addEventListener('fx:perf', on)
    return () => window.removeEventListener('fx:perf', on)
  }, [prefix])
  return { lines, say }
}

/** Inline fx styles left on `root` and its descendants, and cut-in bands still in the DOM. */
export function leftovers(root: Element | null): string {
  const els = root ? [root, ...Array.from(root.querySelectorAll<HTMLElement>('*'))] : []
  const bad = els.filter((el) => PROPS.some((p) => (el as HTMLElement).style?.getPropertyValue(p)))
  return `inline ${PROPS.join('/')} left: ${bad.length}; cut-in bands in DOM: ${document.querySelectorAll('.fx-cutin').length}`
}

export function Card({ title, children, actions, lines }: { title: string; children: ReactNode; actions: ReactNode; lines: string[] }) {
  return (
    <div className="flex flex-col gap-3 rounded-md border border-line bg-bg p-3">
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <span className="mr-auto font-semibold">{title}</span>
        {actions}
      </div>
      {children}
      <pre className="min-h-10 whitespace-pre-wrap text-xs text-muted">{lines.join('\n')}</pre>
    </div>
  )
}
