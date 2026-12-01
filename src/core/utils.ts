export const raf: (cb: FrameRequestCallback) => number =
  typeof requestAnimationFrame === 'function'
    ? (cb) => requestAnimationFrame(cb)
    : (cb) => setTimeout(() => cb(Date.now()), 16) as unknown as number

export const caf: (handle: number) => void =
  typeof cancelAnimationFrame === 'function' ? (h) => cancelAnimationFrame(h) : (h) => clearTimeout(h)

export function now(): number {
  return typeof performance !== 'undefined' ? performance.now() : Date.now()
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value))
}

export function toPx(value: number): string {
  return `${Math.round(value * 100) / 100}px`
}

export function parseRadius(style: CSSStyleDeclaration): number | null {
  const raw = style.borderTopLeftRadius || style.borderRadius
  if (!raw) return null
  const first = raw.split(/\s+/)[0] ?? ''
  if (first.endsWith('%')) return null
  const n = Number.parseFloat(first)
  return Number.isFinite(n) ? n : null
}

export function computedPadding(style: CSSStyleDeclaration): Record<string, string> {
  return {
    'padding-top': style.paddingTop,
    'padding-right': style.paddingRight,
    'padding-bottom': style.paddingBottom,
    'padding-left': style.paddingLeft,
  }
}

export function isHidden(element: Element): boolean {
  const el = element as HTMLElement
  if (el.hidden) return true
  const style = getComputedStyle(element)
  return style.display === 'none' || style.visibility === 'hidden'
}

export function isReducedMotion(options: { respectReducedMotion: boolean }): boolean {
  if (!options.respectReducedMotion || typeof matchMedia !== 'function') return false
  return matchMedia('(prefers-reduced-motion: reduce)').matches
}
