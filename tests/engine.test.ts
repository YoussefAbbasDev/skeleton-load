import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createSkeletonLoad } from '../src/core/singleton'
import type { SkeletonEngine } from '../src/core/engine'

let engine: SkeletonEngine | null = null

function boot(html: string, options: Parameters<typeof createSkeletonLoad>[0] = {}): SkeletonEngine {
  document.body.innerHTML = html
  engine = createSkeletonLoad({ delay: 0, minVisible: 0, maxWait: 0, ...options })
  engine.start()
  return engine
}

async function tick(ms = 0): Promise<void> {
  await vi.advanceTimersByTimeAsync(ms)
}

beforeEach(() => {
  vi.useFakeTimers()
  document.head.innerHTML = ''
  document.body.innerHTML = ''
})

afterEach(() => {
  engine?.destroy()
  engine = null
  vi.clearAllTimers()
  vi.useRealTimers()
})

describe('automatic media', () => {
  it('wraps an unloaded <img> without any attribute', async () => {
    boot('<div class="wrap"><img src="/a.jpg" width="320" height="200"></div>')
    await tick()
    const overlay = document.querySelector('.skl-overlay')
    expect(overlay).toBeTruthy()
    expect(overlay?.getAttribute('data-skl-kind')).toBe('media')
  })

  it('does not touch images marked with data-skeleton="off"', async () => {
    boot('<div data-skeleton="off"><img src="/a.jpg"></div>')
    await tick()
    expect(document.querySelector('.skl-overlay')).toBeNull()
  })

  it('respects autoMedia: false', async () => {
    boot('<img src="/a.jpg">', { autoMedia: false })
    await tick()
    expect(document.querySelector('.skl-overlay')).toBeNull()
  })
})

describe('containers', () => {
  it('shows the requested shape on an empty container', async () => {
    boot('<div id="card" data-skeleton="card"></div>')
    await tick()
    expect(document.querySelector('.skl-overlay .skl-card')).toBeTruthy()
    expect(document.getElementById('card')?.getAttribute('data-skl-state')).toBe('loading')
  })

  it('mirrors auto containers with a fallback when there is nothing to measure', async () => {
    boot('<div id="zone" data-skeleton="auto"></div>')
    await tick()
    const overlay = document.querySelector('.skl-overlay')
    expect(overlay?.getAttribute('data-skl-layout')).toBe('stack')
    expect(overlay?.querySelectorAll('.skl-block').length).toBeGreaterThan(0)
  })

  it('draws grid fallbacks with the requested number of cards', async () => {
    boot('<div data-skeleton="grid" data-skeleton-cols="4" data-skeleton-count="8"></div>')
    await tick()
    const overlay = document.querySelector('.skl-overlay')
    expect(overlay?.getAttribute('data-skl-layout')).toBe('grid')
    expect(overlay?.querySelectorAll('.skl-cell').length).toBe(8)
  })

  it('skips containers that already have content', async () => {
    boot('<div data-skeleton="card"><h2>Real title</h2></div>')
    await tick()
    expect(document.querySelector('.skl-overlay')).toBeNull()
  })

  it('forces a skeleton when data-skeleton-state="loading"', async () => {
    boot('<div data-skeleton="card" data-skeleton-state="loading"><h2>Real title</h2></div>')
    await tick()
    expect(document.querySelector('.skl-overlay')).toBeTruthy()
  })

  it('reveals the content once children arrive', async () => {
    const host = document.createElement('div')
    host.setAttribute('data-skeleton', 'list')
    document.body.appendChild(host)
    engine = createSkeletonLoad({ delay: 0, minVisible: 0, maxWait: 0 })
    engine.start()
    await tick()
    expect(host.getAttribute('data-skl-state')).toBe('loading')

    const child = document.createElement('p')
    child.textContent = 'loaded'
    host.appendChild(child)
    await tick(400)

    expect(document.querySelector('.skl-overlay')).toBeNull()
    expect(host.hasAttribute('data-skl-state')).toBe(false)
  })

  it('ends when data-skeleton-state switches to done', async () => {
    boot('<div id="forced" data-skeleton="text" data-skeleton-state="loading"></div>')
    await tick()
    expect(document.querySelector('.skl-overlay')).toBeTruthy()

    document.getElementById('forced')?.setAttribute('data-skeleton-state', 'done')
    await tick(400)
    expect(document.querySelector('.skl-overlay')).toBeNull()
  })

  it('treats data-skeleton="off" as an opt-out for the subtree', async () => {
    boot('<section data-skeleton="off"><div data-skeleton="card"></div></section>')
    await tick()
    expect(document.querySelector('.skl-overlay')).toBeNull()
  })
})

describe('configuration', () => {
  it('inherits the preset from the closest ancestor', async () => {
    boot('<section data-skeleton-preset="pulse"><div data-skeleton="card"></div></section>')
    await tick()
    expect(document.querySelector('.skl-overlay')?.getAttribute('data-skl-preset')).toBe('pulse')
  })

  it('injects the stylesheet once', async () => {
    boot('<div></div>')
    engine?.refresh()
    expect(document.querySelectorAll('#skeleton-load-styles').length).toBe(1)
  })

  it('honours an explicit tone and inherits it from an ancestor', async () => {
    boot('<div data-skeleton="card"></div>', { theme: 'dark' })
    await tick()
    expect(document.querySelector('.skl-overlay')?.getAttribute('data-skl-tone')).toBe('dark')

    engine?.destroy()
    document.head.innerHTML = ''
    document.body.innerHTML = ''
    boot('<section data-skeleton-theme="light"><div data-skeleton="card"></div></section>', { theme: 'dark' })
    await tick()
    expect(document.querySelector('.skl-overlay')?.getAttribute('data-skl-tone')).toBe('light')
  })

  it('repaints when an ancestor theme changes', async () => {
    boot('<section id="wrap"><div data-skeleton="card"></div></section>')
    await tick()
    expect(document.querySelector('.skl-overlay')?.getAttribute('data-skl-tone')).toBe('light')

    document.getElementById('wrap')?.setAttribute('data-skeleton-theme', 'dark')
    await tick()
    expect(document.querySelector('.skl-overlay')?.getAttribute('data-skl-tone')).toBe('dark')
  })

  it('repaints when a shape attribute changes', async () => {
    boot('<div id="cells" data-skeleton="grid" data-skeleton-count="2"></div>')
    await tick()
    expect(document.querySelectorAll('.skl-cell').length).toBe(2)

    document.getElementById('cells')?.setAttribute('data-skeleton-count', '5')
    await tick(20)
    expect(document.querySelectorAll('.skl-cell').length).toBe(5)
  })

  it('can be driven manually', async () => {
    boot('<div id="manual"><p>already here</p></div>')
    await tick()
    expect(document.querySelector('.skl-overlay')).toBeNull()

    engine?.show(document.getElementById('manual')!)
    await tick()
    expect(document.querySelector('.skl-overlay')).toBeTruthy()

    engine?.hide(document.getElementById('manual')!)
    await tick(400)
    expect(document.querySelector('.skl-overlay')).toBeNull()
  })

  it('reports what is currently loading', async () => {
    boot('<div data-skeleton="card"></div>')
    await tick()
    expect(engine?.active.length).toBe(1)
  })
})
