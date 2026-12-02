#!/usr/bin/env node
import { createServer } from 'node:http'
import { spawn } from 'node:child_process'
import { readdir, readFile, stat } from 'node:fs/promises'
import { dirname, extname, join, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))

const paint = (code: number) => (value: string): string =>
  process.stdout.isTTY ? `\u001b[${code}m${value}\u001b[0m` : value

const bold = paint(1)
const dim = paint(2)
const green = paint(32)
const cyan = paint(36)
const yellow = paint(33)
const red = paint(31)

function minifyCss(css: string): string {
  return css
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/\s+/g, ' ')
    .replace(/\s*([{}:;,>])\s*/g, '$1')
    .replace(/;}/g, '}')
    .trim()
}

async function asset(name: string): Promise<string | null> {
  try {
    return await readFile(join(here, name), 'utf8')
  } catch {
    return null
  }
}

function args(argv: string[]): { command: string; flags: Map<string, string | true> } {
  const [command = 'help', ...rest] = argv
  const flags = new Map<string, string | true>()
  for (let i = 0; i < rest.length; i++) {
    const token = rest[i]
    if (!token || !token.startsWith('--')) continue
    const key = token.slice(2)
    const next = rest[i + 1]
    if (next && !next.startsWith('--')) {
      flags.set(key, next)
      i++
    } else {
      flags.set(key, true)
    }
  }
  return { command, flags }
}

async function walk(dir: string, files: string[] = [], depth = 0): Promise<string[]> {
  if (depth > 8) return files
  let entries
  try {
    entries = await readdir(dir, { withFileTypes: true })
  } catch {
    return files
  }
  for (const entry of entries) {
    if (entry.name === 'node_modules' || entry.name.startsWith('.')) continue
    const full = join(dir, entry.name)
    if (entry.isDirectory()) await walk(full, files, depth + 1)
    else if (extname(entry.name) === '.html') files.push(full)
  }
  return files
}

async function detect(dir: string): Promise<{ name: string; version: string }[]> {
  try {
    const raw = await readFile(join(dir, 'package.json'), 'utf8')
    const pkg = JSON.parse(raw) as {
      dependencies?: Record<string, string>
      devDependencies?: Record<string, string>
    }
    const all = { ...pkg.dependencies, ...pkg.devDependencies }
    return Object.keys(all)
      .filter((name) =>
        ['next', 'nuxt', 'react', 'vue', 'vite', 'webpack', '@sveltejs/kit', 'astro', 'svelte'].includes(name),
      )
      .map((name) => ({ name, version: all[name] ?? '' }))
  } catch {
    return []
  }
}

function header(): void {
  console.log(`${bold('skeleton-load')} ${dim('· beautiful skeletons for every page')}`)
  console.log()
}

function usage(): void {
  header()
  console.log(`${bold('USAGE')}`)
  console.log('  npx skeleton-load <command> [options]')
  console.log()
  console.log(`${bold('COMMANDS')}`)
  console.log(`  ${cyan('init')}                       Detect your framework and print the exact setup`)
  console.log(`  ${cyan('inject')} [--dir dist]          Add the runtime + CSS to every built .html file`)
  console.log(`  ${cyan('record')} [url] [--port 7317]   Click elements in a live page to copy snippets`)
  console.log()
  console.log(`${bold('ELEMENT API')}`)
  console.log('  <img> / <video> / <iframe>            automatic, no attribute needed')
  console.log('  data-skeleton="auto"                  skeleton every child of a container')
  console.log('  data-skeleton="card|grid|list|text|table|media|avatar|chart|profile"')
  console.log('  data-skeleton-state="loading|done"    drive it from your own code')
  console.log('  data-skeleton-preset="shimmer|pulse|static"')
  console.log('  data-skeleton="off"                   never touch this subtree')
  console.log()
  console.log(`${dim('Docs: https://www.npmjs.com/package/skeleton-load')}`)
}

async function init(dir: string): Promise<void> {
  header()
  const found = await detect(dir)
  const names = found.map((f) => f.name)
  console.log(`${dim('project:')} ${resolve(dir)}`)
  console.log(`${dim('detected:')} ${found.length ? found.map((f) => `${f.name}@${f.version}`).join(', ') : 'no framework (plain HTML)'}`)
  console.log()

  if (names.includes('next')) {
    console.log(`${bold('1) next.config.mjs')}`)
    console.log(cyan(`import { withSkeleton } from 'skeleton-load/next'`))
    console.log(cyan(`export default withSkeleton({}, { preset: 'shimmer', delay: 120 })`))
  } else if (names.includes('vite') || names.includes('svelte') || names.includes('astro')) {
    console.log(`${bold('1) vite.config.ts')}`)
    console.log(cyan(`import { skeletonLoad } from 'skeleton-load/vite'`))
    console.log(cyan(`export default defineConfig({ plugins: [skeletonLoad({ preset: 'shimmer' })] })`))
  } else if (names.includes('react') || names.includes('vue') || names.includes('nuxt')) {
    console.log(`${bold('1) start the engine once (main.ts / plugin)')}`)
    console.log(cyan(`import { ensureStarted } from 'skeleton-load'`))
    console.log(cyan(`ensureStarted({ preset: 'shimmer' })`))
  } else {
    console.log(`${bold('1) add one line before </body>')}`)
    console.log(cyan(`<script src="https://cdn.jsdelivr.net/npm/skeleton-load/dist/skeleton-load.auto.js" defer></script>`))
  }

  console.log()
  console.log(`${bold('2) mark the dynamic zones (one attribute each)')}`)
  console.log(cyan(`<main data-skeleton="auto"> ... </main>`))
  console.log(dim('   images, video and iframes need nothing at all.'))
  console.log()
  console.log(`${bold('3) define the shapes you care about')}`)
  console.log(cyan(`<div id="products" data-skeleton="grid" data-skeleton-cols="3"></div>`))
  console.log(cyan(`<section data-skeleton="card"></section>`))
  console.log()
  console.log(`${bold('4) build, then measure')}`)
  console.log(cyan(`npm run build && npx skeleton-load inject --dir dist`))
  console.log(cyan(`npx skeleton-load record http://localhost:3000`))
}

async function inject(dir: string, flags: Map<string, string | true>): Promise<void> {
  header()
  const css = await asset('skeleton-load.css')
  const runtime = await asset('skeleton-load.auto.js')
  if (!css || !runtime) {
    console.error(red('dist assets are missing. Run `npm run build` inside the package first.'))
    process.exitCode = 1
    return
  }

  const external = typeof flags.get('external') === 'string' ? String(flags.get('external')) : null
  const runtimeTag = external
    ? `<script src="${external}" defer></script>`
    : `<script>${runtime}</script>`
  const code = `<style data-skeleton-load>${minifyCss(css)}</style>${runtimeTag}`
  const output = resolve(dir)
  const files = await walk(output)
  let touched = 0

  for (const file of files) {
    const html = await readFile(file, 'utf8')
    if (html.includes('data-skeleton-load')) continue
    const next = /<\/head>/i.test(html) ? html.replace(/<\/head>/i, `${code}</head>`) : `${code}${html}`
    const { writeFile } = await import('node:fs/promises')
    await writeFile(file, next, 'utf8')
    touched++
    console.log(`  ${green('✓')} ${relative(process.cwd(), file)}`)
  }

  console.log()
  console.log(`${bold(String(touched))} page(s) updated in ${dim(output)}`)
  console.log(dim('Re-run after a rebuild — the marker keeps it idempotent.'))
}

function openBrowser(target: string): void {
  const platform = process.platform
  const command = platform === 'win32' ? 'cmd' : platform === 'darwin' ? 'open' : 'xdg-open'
  const params = platform === 'win32' ? ['/c', 'start', '', target] : [target]
  try {
    spawn(command, params, { stdio: 'ignore', detached: true }).unref()
  } catch {
    /* ignore */
  }
}

async function record(target: string | null, port: number): Promise<void> {
  header()
  const code = await asset('skeleton-load.record.js')
  if (!code) {
    console.error(red('skeleton-load.record.js is missing. Run `npm run build` first.'))
    process.exitCode = 1
    return
  }

  const server = createServer((request, response) => {
    const url = request.url ?? '/'
    response.setHeader('Access-Control-Allow-Origin', '*')
    if (url.startsWith('/skeleton-load.record.js')) {
      response.setHeader('Content-Type', 'application/javascript; charset=utf-8')
      response.end(code)
      return
    }
    response.setHeader('Content-Type', 'text/html; charset=utf-8')
    response.end(`<!doctype html><meta charset="utf-8"><title>skeleton-load recorder</title>
<body style="font:14px/1.6 ui-sans-serif,system-ui;max-width:640px;margin:64px auto;padding:0 24px">
<h1 style="font-size:20px">skeleton-load recorder</h1>
<p>Paste this in the DevTools console of the page you are styling:</p>
<pre style="background:#111;color:#eee;padding:16px;border-radius:10px;overflow:auto"><code>const s=document.createElement('script');s.src='http://localhost:${port}/skeleton-load.record.js';document.head.appendChild(s)</code></pre>
<p>Then click any element to copy its data attributes.</p></body>`)
  })

  server.on('error', (error: NodeJS.ErrnoException) => {
    if (error.code === 'EADDRINUSE') {
      console.error(red(`port ${port} is busy — try --port ${port + 1}`))
    } else {
      console.error(red(error.message))
    }
    process.exitCode = 1
  })

  server.listen(port, () => {
    const snippet = `const s=document.createElement('script');s.src='http://localhost:${port}/skeleton-load.record.js';document.head.appendChild(s)`
    console.log(`${green('recorder ready')} ${dim(`http://localhost:${port}`)}`)
    console.log()
    console.log(`${bold('Paste in the DevTools console:')}`)
    console.log(cyan(snippet))
    console.log()
    if (target) {
      openBrowser(target)
      console.log(`${dim('opened')} ${target}`)
    }
    console.log(dim('Ctrl+C stops the recorder.'))
  })

  const shutdown = () => {
    server.close()
    process.exit(0)
  }
  process.on('SIGINT', shutdown)
  process.on('SIGTERM', shutdown)
}

async function main(): Promise<void> {
  const { command, flags } = args(process.argv.slice(2))
  const cwd = process.cwd()

  switch (command) {
    case 'init':
      await init(cwd)
      break
    case 'inject': {
      const dir = flags.get('dir')
      await inject(typeof dir === 'string' ? dir : 'dist', flags)
      break
    }
    case 'record': {
      const rawPort = flags.get('port')
      const port = typeof rawPort === 'string' ? Number(rawPort) : 7317
      const target = process.argv.slice(3).find((value) => /^https?:\/\//.test(value)) ?? null
      await record(target, Number.isFinite(port) ? port : 7317)
      break
    }
    case 'version':
    case '--version':
    case '-v':
      console.log(JSON.parse(await readFile(join(here, '..', 'package.json'), 'utf8')).version)
      break
    default:
      usage()
  }
}

void main()

export { main, inject, init, record }
