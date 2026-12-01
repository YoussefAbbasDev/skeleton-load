import { createServer } from 'node:http'
import { readFile, stat } from 'node:fs/promises'
import { extname, join, normalize, resolve } from 'node:path'

const root = resolve(process.cwd())
const port = Number(process.env.PORT ?? 4173)

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.woff2': 'font/woff2',
  '.map': 'application/json',
}

const sleep = (ms) => new Promise((resolvePromise) => setTimeout(resolvePromise, ms))

function hash(value) {
  let h = 2166136261
  for (let i = 0; i < value.length; i++) {
    h ^= value.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return Math.abs(h)
}

function art(id) {
  const seed = hash(id)
  const hue = seed % 360
  const hue2 = (hue + 46) % 360
  const hue3 = (hue + 180) % 360
  const rotate = seed % 40
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 600" preserveAspectRatio="xMidYMid slice">
  <defs>
    <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="hsl(${hue} 78% 72%)"/>
      <stop offset="1" stop-color="hsl(${hue2} 74% 58%)"/>
    </linearGradient>
    <linearGradient id="g2" x1="1" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="hsl(${hue3} 70% 62%)" stop-opacity=".9"/>
      <stop offset="1" stop-color="hsl(${hue} 80% 46%)" stop-opacity=".2"/>
    </linearGradient>
  </defs>
  <rect width="800" height="600" fill="url(#g)"/>
  <g transform="rotate(${rotate} 400 300)" opacity=".9">
    <circle cx="${140 + (seed % 220)}" cy="${120 + (seed % 160)}" r="${120 + (seed % 90)}" fill="url(#g2)"/>
    <rect x="${380 + (seed % 60)}" y="${260 + (seed % 80)}" width="300" height="300" rx="64" fill="#ffffff" opacity=".16"/>
    <circle cx="${620 - (seed % 120)}" cy="${160 + (seed % 100)}" r="70" fill="#ffffff" opacity=".22"/>
  </g>
  <rect x="40" y="480" width="220" height="72" rx="36" fill="#0b0b12" opacity=".55"/>
  <text x="76" y="527" fill="#fff" font-family="ui-sans-serif,system-ui,sans-serif" font-size="26" font-weight="600" letter-spacing=".5">${id}</text>
</svg>`
}

const server = createServer(async (request, response) => {
  const url = new URL(request.url ?? '/', `http://localhost:${port}`)
  let pathname = decodeURIComponent(url.pathname)

  try {
    if (pathname.startsWith('/demo/slow/')) {
      const id = pathname.slice('/demo/slow/'.length) || 'image'
      const delay = 550 + (hash(id) % 900)
      await sleep(delay)
      const body = art(id)
      response.writeHead(200, { 'Content-Type': 'image/svg+xml', 'Cache-Control': 'no-store' })
      response.end(body)
      return
    }

    if (pathname === '/') {
      response.writeHead(302, { Location: '/demo/index.html' })
      response.end()
      return
    }

    if (pathname.endsWith('/')) pathname += 'index.html'
    const filePath = normalize(join(root, pathname))
    if (!filePath.startsWith(root)) {
      response.writeHead(403)
      response.end('forbidden')
      return
    }

    const info = await stat(filePath).catch(() => null)
    if (!info) {
      response.writeHead(404, { 'Content-Type': 'text/plain' })
      response.end('not found')
      return
    }
    if (info.isDirectory()) {
      pathname += '/index.html'
      const nested = normalize(join(root, pathname))
      const body = await readFile(nested)
      response.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' })
      response.end(body)
      return
    }

    const body = await readFile(filePath)
    response.writeHead(200, {
      'Content-Type': MIME[extname(filePath)] ?? 'application/octet-stream',
      'Cache-Control': pathname.startsWith('/dist/') ? 'no-store' : 'no-cache',
    })
    response.end(body)
  } catch (error) {
    response.writeHead(500, { 'Content-Type': 'text/plain' })
    response.end(String(error))
  }
})

server.listen(port, () => {
  console.log(`\n  skeleton-load demo  →  http://localhost:${port}\n`)
})
