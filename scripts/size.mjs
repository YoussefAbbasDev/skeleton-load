import { readFile, stat } from 'node:fs/promises'
import { gzipSync } from 'node:zlib'

const files = [
  'dist/skeleton-load.auto.js',
  'dist/skeleton-load.record.js',
  'dist/index.js',
  'dist/react/index.js',
  'dist/vue/index.js',
  'dist/plugins/vite.js',
  'dist/skeleton-load.css',
]

let failed = false
for (const file of files) {
  try {
    const [buffer, info] = await Promise.all([readFile(file), stat(file)])
    const gzip = gzipSync(buffer, { level: 9 })
    const budget = file.includes('auto') ? 12 * 1024 : undefined
    const over = budget !== undefined && gzip.length > budget
    if (over) failed = true
    console.log(
      `${file.padEnd(34)} ${String(Math.round(info.size / 1024)).padStart(4)} kB  →  ${(
        gzip.length / 1024
      ).toFixed(2)} kB gzip${over ? '  ✗ over budget' : ''}`,
    )
  } catch {
    console.log(`${file.padEnd(34)} missing`)
    failed = true
  }
}

if (failed) process.exitCode = 1
