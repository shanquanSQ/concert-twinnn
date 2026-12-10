// Sums the gzip size of the JS that dist/index.html loads initially (entry scripts + modulepreloads). Fails above the budget.
import { readFileSync } from 'node:fs'
import { gzipSync } from 'node:zlib'

const BUDGET_KB = 160
const dist = new URL('../dist/', import.meta.url)
const html = readFileSync(new URL('index.html', dist), 'utf8')

const srcs = new Set()
for (const [, src] of html.matchAll(/<script[^>]*\stype="module"[^>]*\ssrc="([^"]+)"/g)) srcs.add(src)
for (const [, href] of html.matchAll(/<link[^>]*\srel="modulepreload"[^>]*\shref="([^"]+)"/g)) srcs.add(href)
if (srcs.size === 0) {
  console.error('size: no initial JS found in dist/index.html (run pnpm build first)')
  process.exit(1)
}

let total = 0
for (const src of srcs) {
  const bytes = gzipSync(readFileSync(new URL(src.replace(/^\//, ''), dist)), { level: 9 }).length
  total += bytes
  console.log(`${(bytes / 1024).toFixed(1).padStart(7)} kB  ${src}`)
}
const kb = total / 1024
console.log(`${kb.toFixed(1).padStart(7)} kB  total initial JS (gzip), budget ${BUDGET_KB} kB`)
if (kb > BUDGET_KB) process.exit(1)
