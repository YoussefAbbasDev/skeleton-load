import type { ElementSpec, Preset } from './types'
import { clamp, computedPadding, parseRadius } from './utils'

type StyleMap = Record<string, string>

function make(tag: string, className: string, style: StyleMap = {}): HTMLElement {
  const node = document.createElement(tag)
  if (className) node.className = className
  for (const key of Object.keys(style)) {
    const value = style[key]
    if (value !== undefined) node.style.setProperty(key, value)
  }
  return node
}

function block(style: StyleMap = {}, extra = ''): HTMLElement {
  return make('div', `skl-block ${extra}`.trim(), style)
}

function relativeLuminance(color: string): number | null {
  const match = color.match(/rgba?\(([^)]+)\)/i)
  if (!match || !match[1]) return null
  const parts = match[1].split(',').map((value) => Number.parseFloat(value.trim()))
  const [r, g, b, a] = parts
  if (r === undefined || g === undefined || b === undefined) return null
  if (a !== undefined && a < 0.5) return null
  const channel = (value: number): number => {
    const v = value / 255
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4
  }
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b)
}

/** Finds the first opaque background behind an element and picks a skeleton tone. */
function surfaceOf(element: Element): { tone: 'light' | 'dark'; color: string } {
  let node: Element | null = element
  let depth = 0
  while (node && depth < 24) {
    let background = ''
    try {
      background = getComputedStyle(node).backgroundColor
    } catch {
      background = ''
    }
    const luminance = relativeLuminance(background)
    if (luminance !== null) {
      return { tone: luminance < 0.42 ? 'dark' : 'light', color: background }
    }
    node = node.parentElement
    depth++
  }
  const dark = typeof matchMedia === 'function' && matchMedia('(prefers-color-scheme: dark)').matches
  return { tone: dark ? 'dark' : 'light', color: dark ? '#0b0d12' : '#ffffff' }
}

function line(width: string, height?: string): HTMLElement {
  return block({ width, ...(height ? { height } : {}) }, 'skl-line')
}

function textLines(count: number): HTMLElement {
  const wrap = make('div', 'skl-lines')
  const widths = ['100%', '92%', '97%', '88%', '94%', '84%']
  for (let i = 0; i < count; i++) {
    const isLast = i === count - 1 && count > 1
    wrap.appendChild(line(isLast ? '58%' : (widths[i % widths.length] ?? '100%')))
  }
  return wrap
}

function cardBlock(spec: ElementSpec): HTMLElement {
  const card = make('div', 'skl-card')
  const ratio = spec.ratio ?? '16/10'
  card.appendChild(block({ width: '100%', 'aspect-ratio': ratio }))
  card.appendChild(line('68%', '0.8em'))
  const lines = make('div', 'skl-lines')
  lines.appendChild(line('100%'))
  lines.appendChild(line('82%'))
  card.appendChild(lines)
  card.appendChild(block({ width: '34%', height: '1.15em', 'border-radius': '999px' }))
  return card
}

/** A grid cell that mimics a real card: surface, border, flush media, padded body. */
function gridCell(spec: ElementSpec): HTMLElement {
  const cell = make('div', 'skl-cell')
  cell.appendChild(
    block({ width: '100%', 'aspect-ratio': spec.ratio ?? '16/10', 'border-radius': '0' }),
  )
  const body = make('div', 'skl-cell-body')
  body.appendChild(line('58%', '0.82em'))
  body.appendChild(line('36%'))
  body.appendChild(line('92%'))
  const footer = make('div', 'skl-row', { 'justify-content': 'space-between', 'margin-top': '6px' })
  footer.appendChild(block({ width: '28%', height: '1.15em', 'border-radius': '999px' }))
  footer.appendChild(block({ width: '24%', height: '1.5em', 'border-radius': '999px' }))
  body.appendChild(footer)
  cell.appendChild(body)
  return cell
}

function rowBlock(withAvatar: boolean): HTMLElement {
  const row = make('div', 'skl-row')
  if (withAvatar) {
    row.appendChild(block({ width: '40px', height: '40px' }, 'skl-circle'))
  }
  const lines = make('div', 'skl-lines')
  lines.appendChild(line('62%'))
  lines.appendChild(line('40%'))
  row.appendChild(lines)
  return row
}

function tableBlock(spec: ElementSpec): HTMLElement {
  const wrap = make('div', 'skl-table')
  const header = make('div', 'skl-trow skl-thead')
  for (const width of ['54%', '66%', '58%', '50%']) header.appendChild(line(width, '10px'))
  wrap.appendChild(header)

  const rows = clamp(spec.count, 1, 12)
  for (let i = 0; i < rows; i++) {
    const row = make('div', 'skl-trow')
    const who = make('div', 'skl-who')
    who.appendChild(block({ width: '30px', height: '30px', 'min-height': '0' }, 'skl-circle'))
    const lines = make('div', 'skl-lines', { gap: '7px' })
    lines.appendChild(line('86%', '10px'))
    lines.appendChild(line('52%', '10px'))
    who.appendChild(lines)
    row.appendChild(who)
    row.appendChild(line('62%', '12px'))
    row.appendChild(line('54%', '12px'))
    row.appendChild(line('58%', '12px'))
    wrap.appendChild(row)
  }
  return wrap
}

function chartBlock(): HTMLElement {
  const chart = make('div', 'skl-chart')
  const heights = ['38%', '64%', '48%', '86%', '58%', '74%', '44%']
  for (const h of heights) {
    chart.appendChild(block({ height: h, width: '100%', 'border-radius': '6px' }))
  }
  return chart
}

function mediaBlock(spec: ElementSpec): HTMLElement {
  const wrap = make('div', 'skl-lines', { width: '100%', height: '100%' })
  const ratio = spec.ratio ?? '16/9'
  wrap.appendChild(
    block({ width: '100%', height: '100%', 'min-height': '48px', 'aspect-ratio': ratio, 'border-radius': 'inherit' }),
  )
  return wrap
}

function avatarBlock(spec: ElementSpec): HTMLElement {
  const size = spec.height ? `${spec.height}px` : 'clamp(32px, 42%, 64px)'
  const wrap = make('div', 'skl-lines', { width: '100%', height: '100%', 'align-items': 'center', 'justify-content': 'center' })
  wrap.appendChild(block({ width: size, height: size, 'min-height': '0' }, 'skl-circle'))
  return wrap
}

function profileBlock(spec: ElementSpec): HTMLElement {
  const wrap = make('div', 'skl-lines', { 'align-items': 'center', 'justify-content': 'center', height: '100%', gap: '12px' })
  const size = spec.height ? `${spec.height}px` : '72px'
  wrap.appendChild(block({ width: size, height: size, 'min-height': '0' }, 'skl-circle'))
  wrap.appendChild(line('46%'))
  wrap.appendChild(line('30%'))
  return wrap
}

function autoFallback(spec: ElementSpec): HTMLElement {
  const count = clamp(spec.count, 1, 8)
  const wrap = make('div', 'skl-lines', { width: '100%', gap: '12px' })
  wrap.appendChild(line('34%', '0.85em'))
  for (let i = 0; i < count; i++) {
    const cell = make('div', 'skl-cell skl-cell-pad')
    cell.appendChild(rowBlock(true))
    wrap.appendChild(cell)
  }
  return wrap
}

function mirror(host: Element, overlay: HTMLElement, spec: ElementSpec, depth: number): number {
  const hostEl = host as HTMLElement
  const rect = hostEl.getBoundingClientRect()
  const originLeft = rect.left + hostEl.clientLeft
  const originTop = rect.top + hostEl.clientTop
  const width = hostEl.clientWidth || rect.width
  const height = hostEl.clientHeight || rect.height
  if (width < 8 || height < 8) return 0

  const targets: Element[] = []
  const walk = (parent: Element, level: number): void => {
    for (const child of Array.from(parent.children)) {
      if (child.classList.contains('skl-overlay')) continue
      const style = getComputedStyle(child)
      if (style.display === 'none' || style.visibility === 'hidden') continue
      targets.push(child)
      if (level < depth) walk(child, level + 1)
    }
  }
  walk(host, 1)

  let count = 0
  for (const child of targets) {
    if (count >= 64) break
    const r = child.getBoundingClientRect()
    if (r.width < 4 || r.height < 4) continue
    let left = r.left - originLeft
    let top = r.top - originTop
    if (left > width - 2 || top > height - 2) continue
    left = clamp(left, 0, Math.max(0, width - 4))
    top = clamp(top, 0, Math.max(0, height - 4))
    const w = Math.min(r.width, width - left)
    const h = Math.min(r.height, height - top)
    if (w < 4 || h < 4) continue
    const style = getComputedStyle(child)
    const radius = spec.radius ?? (child.tagName === 'IMG' ? 8 : clamp(parseRadius(style) ?? 8, 0, 24))
    const textLike = child.childElementCount === 0 && (child.textContent ?? '').trim().length > 0
    const node = block({
      left: `${Math.round(left)}px`,
      top: `${Math.round(top)}px`,
      width: `${Math.round(w)}px`,
      height: `${Math.round(h)}px`,
      'border-radius': `${radius}px`,
      ...(textLike ? { 'border-radius': '999px', height: `${Math.min(Math.round(h), 16)}px` } : {}),
    })
    overlay.appendChild(node)
    count++
  }
  return count
}

export interface OverlayContext {
  host: Element
  spec: ElementSpec
  media: boolean
  preset: Preset
  theme?: 'auto' | 'light' | 'dark'
}

export function buildOverlay(ctx: OverlayContext): HTMLElement {
  const { host, spec, media, preset } = ctx
  const overlay = make('div', 'skl-overlay')
  overlay.dataset.sklPreset = preset
  overlay.dataset.sklKind = media ? 'media' : 'container'
  overlay.setAttribute('aria-hidden', 'true')

  const style = getComputedStyle(host)
  const surface = surfaceOf(media ? (host.parentElement ?? host) : host)
  const forced = ctx.theme === 'light' || ctx.theme === 'dark' ? ctx.theme : null
  overlay.dataset.sklTone = forced ?? surface.tone
  overlay.style.setProperty('--skl-solid', surface.color)

  if (media) {
    overlay.dataset.sklLayout = 'fill'
    const hostRadius = style.borderRadius
    if (hostRadius && hostRadius !== '0px') overlay.style.borderRadius = hostRadius
    overlay.appendChild(block({ width: '100%', height: '100%', 'border-radius': 'inherit' }))
    return overlay
  }

  const pad = computedPadding(style)
  for (const key of Object.keys(pad)) {
    const value = pad[key]
    if (value && value !== '0px') overlay.style.setProperty(key, value)
  }

  if (spec.radius) overlay.style.setProperty('--skl-radius', `${spec.radius}px`)

  switch (spec.shape) {
    case 'text':
      overlay.dataset.sklLayout = 'stack'
      overlay.appendChild(textLines(spec.lines))
      break
    case 'card':
      overlay.dataset.sklLayout = 'stack'
      overlay.appendChild(cardBlock(spec))
      break
    case 'grid': {
      overlay.dataset.sklLayout = 'grid'
      overlay.style.setProperty('--skl-cols', String(spec.cols))
      for (let i = 0; i < spec.count; i++) overlay.appendChild(gridCell(spec))
      break
    }
    case 'list': {
      overlay.dataset.sklLayout = 'stack'
      for (let i = 0; i < spec.count; i++) overlay.appendChild(rowBlock(true))
      break
    }
    case 'table':
      overlay.dataset.sklLayout = 'stack'
      overlay.appendChild(tableBlock(spec))
      break
    case 'media':
      overlay.dataset.sklLayout = 'stack'
      overlay.appendChild(mediaBlock(spec))
      break
    case 'avatar':
      overlay.dataset.sklLayout = 'stack'
      overlay.appendChild(avatarBlock(spec))
      break
    case 'chart':
      overlay.dataset.sklLayout = 'stack'
      overlay.appendChild(chartBlock())
      break
    case 'profile':
      overlay.dataset.sklLayout = 'stack'
      overlay.appendChild(profileBlock(spec))
      break
    default: {
      overlay.dataset.sklLayout = 'mirror'
      const depth = host.getAttribute('data-skeleton-depth') === '2' ? 2 : 1
      const painted = mirror(host, overlay, spec, depth)
      if (!painted) {
        overlay.dataset.sklLayout = 'stack'
        overlay.appendChild(autoFallback(spec))
      }
    }
  }

  if (!overlay.style.getPropertyValue('--skl-radius') && spec.radius === null) {
    const hostRadius = parseRadius(style)
    if (hostRadius !== null && hostRadius <= 32) {
      overlay.style.setProperty('--skl-radius', `${hostRadius}px`)
    }
  }

  return overlay
}
