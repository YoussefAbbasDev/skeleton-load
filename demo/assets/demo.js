/* demo UI: toolbar, theme, preset switcher, replay */

const PAGES = [
  { file: 'index.html', label: 'Overview' },
  { file: 'shop.html', label: 'Shop' },
  { file: 'dashboard.html', label: 'Dashboard' },
  { file: 'article.html', label: 'Article' },
  { file: 'spa.html', label: 'SPA' },
]

const PRESETS = ['shimmer', 'pulse', 'static']

function store(key, value) {
  try {
    localStorage.setItem(key, value)
  } catch {
    /* ignore */
  }
}

function read(key, fallback) {
  try {
    return localStorage.getItem(key) ?? fallback
  } catch {
    return fallback
  }
}

function currentFile() {
  const parts = location.pathname.split('/')
  return parts[parts.length - 1] || 'index.html'
}

function preset() {
  const value = read('skl-preset', 'shimmer')
  return PRESETS.includes(value) ? value : 'shimmer'
}

function toolbar() {
  const nav = PAGES.map(
    (page) =>
      `<a href="${page.file}"${page.file === currentFile() ? ' aria-current="page"' : ''}>${page.label}</a>`,
  ).join('')

  const segments = PRESETS.map(
    (name) =>
      `<button type="button" data-preset="${name}" data-active="${
        name === preset() ? '1' : '0'
      }">${name[0].toUpperCase() + name.slice(1)}</button>`,
  ).join('')

  const theme = read('skl-theme', 'auto')
  document.documentElement.dataset.theme = theme

  const bar = document.createElement('header')
  bar.className = 'toolbar'
  bar.innerHTML = `
    <a class="brand" href="index.html">
      <span class="brand-mark">s</span>
      skeleton-load <small>v0.1</small>
    </a>
    <nav class="toolbar-nav">${nav}</nav>
    <span class="toolbar-spacer"></span>
    <span class="chip counter" data-count="0"><span class="dot"></span><b>0</b> loading</span>
    <div class="segmented" role="group" aria-label="Skeleton preset">${segments}</div>
    <button class="icon-button" type="button" data-theme-toggle aria-label="Toggle theme">
      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round">
        <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8Z"/>
      </svg>
    </button>
    <button class="button" type="button" data-replay>Replay</button>
  `

  document.body.prepend(bar)

  bar.querySelectorAll('[data-preset]').forEach((button) => {
    button.addEventListener('click', () => {
      const value = button.dataset.preset
      store('skl-preset', value)
      bar.querySelectorAll('[data-preset]').forEach((node) => {
        node.dataset.active = node.dataset.preset === value ? '1' : '0'
      })
      window.SkeletonLoad?.setPreset(value)
    })
  })

  bar.querySelector('[data-theme-toggle]').addEventListener('click', () => {
    const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark'
    document.documentElement.dataset.theme = next
    store('skl-theme', next)
  })

  bar.querySelector('[data-replay]').addEventListener('click', () => {
    if (typeof window.__demo?.replay === 'function') {
      window.__demo.replay()
    } else {
      location.reload()
    }
  })

  const counter = bar.querySelector('.counter')
  const label = counter.querySelector('b')
  let previous = 0
  setInterval(() => {
    const active = window.SkeletonLoad?.engine?.active?.length ?? 0
    if (active === previous) return
    previous = active
    counter.dataset.count = String(active)
    label.textContent = String(active)
  }, 250)
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', toolbar, { once: true })
} else {
  toolbar()
}

// shared helpers for the page scripts
window.demo = Object.assign(window.demo ?? {}, {
  sleep: (ms) => new Promise((resolve) => setTimeout(resolve, ms)),
  async fill(element, ms, html) {
    if (!element) return
    element.innerHTML = ''
    await new Promise((resolve) => setTimeout(resolve, ms))
    element.innerHTML = html
  },
  async stream(container, ms, items, render) {
    if (!container) return
    container.innerHTML = ''
    await new Promise((resolve) => setTimeout(resolve, ms))
    container.innerHTML = items.map(render).join('')
  },
  money: (value) => `$${value.toFixed(2)}`,
})
