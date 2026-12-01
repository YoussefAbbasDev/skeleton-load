import type { ElementSpec, Preset, ResolvedOptions, Shape, SkeletonOptions, Theme } from './types'

const PRESETS: Preset[] = ['shimmer', 'pulse', 'static']

const SHAPES: Shape[] = [
  'auto',
  'card',
  'grid',
  'list',
  'text',
  'table',
  'media',
  'avatar',
  'chart',
  'profile',
  'off',
]

export const DEFAULTS: ResolvedOptions = {
  preset: 'shimmer',
  theme: 'auto',
  delay: 120,
  minVisible: 300,
  maxWait: 5000,
  autoMedia: true,
  observe: true,
  css: true,
  nonce: '',
  root: null,
  debug: false,
  respectReducedMotion: true,
}

function toNumber(value: string | null, fallback: number): number {
  if (value === null || value === '') return fallback
  const n = Number(value)
  return Number.isFinite(n) ? n : fallback
}

export function resolveOptions(options: SkeletonOptions = {}): ResolvedOptions {
  const merged = { ...DEFAULTS } as ResolvedOptions
  for (const key of Object.keys(options) as (keyof SkeletonOptions)[]) {
    const value = options[key]
    if (value !== undefined) {
      ;(merged as unknown as Record<string, unknown>)[key] = value
    }
  }
  if (!PRESETS.includes(merged.preset)) merged.preset = DEFAULTS.preset
  merged.delay = Math.max(0, merged.delay)
  merged.minVisible = Math.max(0, merged.minVisible)
  merged.maxWait = Math.max(0, merged.maxWait)
  return merged
}

export function normalizePreset(value: string | null | undefined): Preset | null {
  if (!value) return null
  return PRESETS.includes(value as Preset) ? (value as Preset) : null
}

export function normalizeTheme(value: string | null | undefined): Theme | null {
  if (value === 'light' || value === 'dark' || value === 'auto') return value
  return null
}

export function normalizeShape(value: string | null | undefined): Shape | null {
  if (!value) return null
  const v = value.trim().toLowerCase()
  if (v === '' || v === 'true' || v === '1') return 'auto'
  return SHAPES.includes(v as Shape) ? (v as Shape) : null
}

/** Reads the per-element spec from data attributes. */
export function readSpec(element: Element): ElementSpec {
  const el = element as HTMLElement
  const ds = el.dataset
  const rawShape = normalizeShape(el.getAttribute('data-skeleton'))
  return {
    shape: rawShape ?? 'auto',
    state: ds.skeletonState === 'loading' || ds.skeletonState === 'done' ? ds.skeletonState : null,
    preset: normalizePreset(el.getAttribute('data-skeleton-preset')),
    lines: Math.max(1, Math.min(12, toNumber(el.getAttribute('data-skeleton-lines'), 3))),
    ratio: el.getAttribute('data-skeleton-ratio'),
    count: Math.max(1, Math.min(24, toNumber(el.getAttribute('data-skeleton-count'), 4))),
    cols: Math.max(1, Math.min(6, toNumber(el.getAttribute('data-skeleton-cols'), 3))),
    height: el.hasAttribute('data-skeleton-h') ? toNumber(el.getAttribute('data-skeleton-h'), 0) || null : null,
    radius: el.hasAttribute('data-skeleton-radius')
      ? toNumber(el.getAttribute('data-skeleton-radius'), 0) || null
      : null,
  }
}

/** Nearest explicit preset attribute walking up the tree. */
export function inheritedPreset(element: Element): Preset | null {
  let node: Element | null = element
  while (node && node !== document.documentElement) {
    const preset = normalizePreset(node.getAttribute('data-skeleton-preset'))
    if (preset) return preset
    node = node.parentElement
  }
  return normalizePreset(document.documentElement.getAttribute('data-skeleton-preset'))
}

export function inheritedTheme(element: Element): Theme | null {
  let node: Element | null = element
  while (node) {
    const theme = normalizeTheme(node.getAttribute('data-skeleton-theme'))
    if (theme) return theme
    node = node.parentElement
  }
  return null
}

/** `data-skeleton="off"` or `data-skeleton-skip` anywhere up the tree. */
export function isOptedOut(element: Element): boolean {
  let node: Element | null = element
  let depth = 0
  while (node && depth < 64) {
    if (node.hasAttribute('data-skeleton-skip')) return true
    if (node.getAttribute('data-skeleton') === 'off') return true
    node = node.parentElement
    depth++
  }
  return false
}

export function isMedia(element: Element): boolean {
  const tag = element.tagName
  return tag === 'IMG' || tag === 'VIDEO' || tag === 'IFRAME'
}

export function isLoadedMedia(element: Element): boolean {
  const tag = element.tagName
  if (tag === 'IMG') {
    const img = element as HTMLImageElement
    return img.complete && img.naturalWidth > 0
  }
  if (tag === 'VIDEO') {
    const video = element as HTMLVideoElement
    return video.readyState >= 2
  }
  return false
}

/** Inner text/children that count as real content (not our overlay). */
export function hasRealContent(element: Element): boolean {
  for (const child of Array.from(element.children)) {
    if (!child.classList.contains('skl-overlay')) return true
  }
  return (element.textContent ?? '').trim().length > 0
}

export function isLazy(element: Element): boolean {
  const loading = element.getAttribute('loading')
  return loading === 'lazy' || element.getAttribute('data-skeleton-lazy') === 'true'
}
