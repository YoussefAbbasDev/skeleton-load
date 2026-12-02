import {
  hasRealContent,
  inheritedPreset,
  inheritedTheme,
  isLazy,
  isLoadedMedia,
  isMedia,
  isOptedOut,
  normalizePreset,
  readSpec,
  resolveOptions,
} from './config'
import { buildOverlay } from './shapes'
import { injectStyles, removeStyles } from './style'
import type {
  ElementSpec,
  Preset,
  ResolvedOptions,
  Shape,
  SkeletonController,
  SkeletonOptions,
  Theme,
} from './types'
import { now, raf } from './utils'

type EntryState = 'pending' | 'shown' | 'done'

const SPEC_ATTRIBUTES = new Set([
  'data-skeleton',
  'data-skeleton-preset',
  'data-skeleton-lines',
  'data-skeleton-count',
  'data-skeleton-cols',
  'data-skeleton-ratio',
  'data-skeleton-h',
  'data-skeleton-radius',
  'data-skeleton-depth',
])

interface Entry {
  host: Element
  media: boolean
  spec: ElementSpec
  preset: Preset
  forced: boolean
  state: EntryState
  overlay: HTMLElement | null
  container: HTMLElement | null
  timer: ReturnType<typeof setTimeout> | null
  guard: ReturnType<typeof setTimeout> | null
  hideTimer: ReturnType<typeof setTimeout> | null
  fadeTimer: ReturnType<typeof setTimeout> | null
  shownAt: number
  cleanup: Array<() => void>
  prevMinHeight?: string
  prevVisibility?: string
  prevParentPosition?: string
}

function isDisplayNone(element: Element): boolean {
  const el = element as HTMLElement
  if (el.hidden) return true
  try {
    return getComputedStyle(element).display === 'none'
  } catch {
    return false
  }
}

export class SkeletonEngine implements SkeletonController {
  private raw: SkeletonOptions
  private resolved: ResolvedOptions
  private entries = new Map<Element, Entry>()
  private waiting = new Map<Element, () => void>()
  private mo: MutationObserver | null = null
  private io: IntersectionObserver | null = null
  private pending = new Set<Element>()
  private rafId = 0
  private styleEl: HTMLStyleElement | null = null
  private started = false
  private destroyed = false
  private visibilityHandler: (() => void) | null = null
  private stats = { shown: 0, hidden: 0, total: 0 }

  constructor(options: SkeletonOptions = {}) {
    this.raw = { ...options }
    this.resolved = resolveOptions(this.raw)
  }

  get options(): ResolvedOptions {
    return this.resolved
  }

  start(): this {
    if (typeof document === 'undefined') return this
    this.destroyed = false
    if (this.started) return this
    this.started = true

    if (this.resolved.css && !this.styleEl) {
      this.styleEl = injectStyles(this.resolved.nonce)
    }
    if (this.resolved.debug) {
      document.documentElement.setAttribute('data-skl-debug', '')
    }
    this.observe()
    this.bindVisibility()
    this.refresh()
    return this
  }

  stop(): this {
    this.started = false
    this.mo?.disconnect()
    this.mo = null
    this.io?.disconnect()
    this.io = null
    this.waiting.clear()
    if (this.rafId) {
      cancelAnimationFrame(this.rafId)
      this.rafId = 0
    }
    for (const entry of Array.from(this.entries.values())) {
      entry.state = 'done'
      this.teardown(entry, true)
    }
    this.entries.clear()
    document.documentElement.removeAttribute('data-skl-debug')
    return this
  }

  destroy(): void {
    this.stop()
    this.destroyed = true
    if (this.visibilityHandler) {
      document.removeEventListener('visibilitychange', this.visibilityHandler)
      this.visibilityHandler = null
    }
    document.documentElement.removeAttribute('data-skl-idle')
    if (this.styleEl) {
      removeStyles()
      this.styleEl = null
    }
  }

  update(options: SkeletonOptions): this {
    this.raw = { ...this.raw, ...options }
    this.resolved = resolveOptions(this.raw)
    if (this.started) {
      for (const entry of this.entries.values()) {
        const next = entry.spec.preset ?? inheritedPreset(entry.host) ?? this.resolved.preset
        if (entry.preset !== next) {
          entry.preset = next
          if (entry.overlay) entry.overlay.dataset.sklPreset = next
        }
      }
      this.refresh()
    }
    return this
  }

  setPreset(preset: Preset): this {
    return this.update({ preset })
  }

  refresh(root?: ParentNode): this {
    if (!this.started) this.start()
    this.scan(root ?? this.resolved.root ?? document)
    return this
  }

  show(element: Element): this {
    if (!this.started) this.start()
    this.consider(element, true)
    return this
  }

  hide(element: Element): this {
    const entry = this.entries.get(element)
    if (entry) this.finish(entry)
    return this
  }

  /** Elements currently displaying a skeleton. */
  get active(): Element[] {
    return Array.from(this.entries.values())
      .filter((e) => e.state === 'shown')
      .map((e) => e.host)
  }

  get report(): { shown: number; hidden: number; total: number } {
    return { ...this.stats }
  }

  // ----------------------------- internals -----------------------------

  private observe(): void {
    if (typeof MutationObserver === 'undefined') return
    if (!this.mo) {
      this.mo = new MutationObserver((records) => this.onMutations(records))
    }
    this.mo.observe(document.documentElement, {
      childList: true,
      subtree: true,
      characterData: true,
      attributes: true,
      attributeFilter: [...SPEC_ATTRIBUTES, 'data-skeleton-state', 'data-skeleton-theme', 'src', 'loading'],
    })
  }

  private bindVisibility(): void {
    if (this.visibilityHandler) return
    this.visibilityHandler = () => {
      const root = document.documentElement
      if (document.hidden) root.setAttribute('data-skl-idle', '')
      else root.removeAttribute('data-skl-idle')
    }
    document.addEventListener('visibilitychange', this.visibilityHandler)
  }

  private onMutations(records: MutationRecord[]): void {
    const roots: Element[] = []

    for (const record of records) {
      const target = record.target as Element

      if (record.type === 'attributes') {
        const name = record.attributeName
        if (name === 'data-skeleton-state') {
          this.syncState(target)
          continue
        }
        if (name === 'data-skeleton-theme') {
          for (const entry of this.entries.values()) {
            if (entry.host === target || target.contains(entry.host)) this.repaint(entry)
          }
          continue
        }
        if (name && SPEC_ATTRIBUTES.has(name)) {
          if (this.entries.has(target)) this.restart(target)
          else if (this.resolved.observe) roots.push(target)
          continue
        }
        if (name === 'src' && isMedia(target)) {
          if (this.entries.has(target)) this.restart(target)
          else if (this.resolved.observe) roots.push(target)
        }
        continue
      }

      const entry = this.entries.get(target)
      if (entry && !entry.media) {
        if (hasRealContent(target)) this.finish(entry)
      }

      if (record.type === 'characterData') {
        const host = target.parentElement
        const hostEntry = host ? this.entries.get(host) : undefined
        if (hostEntry && !hostEntry.media && hasRealContent(host!)) this.finish(hostEntry)
        continue
      }

      if (!this.resolved.observe) continue
      record.addedNodes.forEach((node) => {
        if (node.nodeType === 1) roots.push(node as Element)
      })
    }

    if (roots.length) this.queueScan(roots)
  }

  private queueScan(roots: Element[]): void {
    for (const root of roots) this.pending.add(root)
    if (this.rafId) return
    this.rafId = raf(() => {
      this.rafId = 0
      const nodes = Array.from(this.pending)
      this.pending.clear()
      for (const node of nodes) {
        if (node.isConnected) this.scan(node)
      }
    })
  }

  private syncState(element: Element): void {
    const state = element.getAttribute('data-skeleton-state')
    const entry = this.entries.get(element)
    if (state === 'loading') {
      if (!entry) this.consider(element, true)
      else if (entry.state === 'done') this.restart(element)
      else entry.forced = true
      return
    }
    if (state === 'done' && entry) this.finish(entry)
  }

  private restart(element: Element): void {
    const entry = this.entries.get(element)
    if (entry) this.teardown(entry, true)
    raf(() => this.consider(element, false))
  }

  private scan(root: ParentNode | null | undefined): void {
    if (!root) return
    const candidates: Element[] = []
    if (root instanceof Element) candidates.push(root)
    const query = (root as ParentNode).querySelectorAll
    if (typeof query === 'function') {
      query.call(root, 'img,video,iframe,[data-skeleton]').forEach((el) => candidates.push(el))
    }
    for (const element of candidates) this.consider(element, false)
  }

  private consider(element: Element, force: boolean): void {
    if (!element.isConnected && force) return
    if (this.entries.has(element)) return
    if (!force && isOptedOut(element)) return

    const media = isMedia(element)
    const spec = readSpec(element)
    if (!media && spec.shape === 'off') return
    if (!force && element.closest('[data-skl-state="loading"]')) return

    if (media) {
      const explicit = element.hasAttribute('data-skeleton')
      if (!this.resolved.autoMedia && !explicit && !force) return
      if (!force && spec.state === 'done') return
      if (!force && isLoadedMedia(element) && spec.state !== 'loading') return
      if (!force && this.resolved.observe && isLazy(element)) {
        this.watchLazy(element)
        return
      }
      this.addEntry(element, true, spec, force || spec.state === 'loading')
      return
    }

    if (!force && spec.state === 'done') return
    const forced = force || spec.state === 'loading'
    if (!forced && hasRealContent(element)) return
    if (!forced && isDisplayNone(element)) return

    this.addEntry(element, false, spec, forced)
  }

  private watchLazy(element: Element): void {
    if (typeof IntersectionObserver === 'undefined') {
      this.consider(element, true)
      return
    }
    if (this.waiting.has(element)) return
    if (!this.io) {
      this.io = new IntersectionObserver(
        (records) => {
          for (const record of records) {
            if (!record.isIntersecting) continue
            const callback = this.waiting.get(record.target)
            if (!callback) continue
            this.waiting.delete(record.target)
            this.io?.unobserve(record.target)
            callback()
          }
        },
        { rootMargin: '320px 0px' },
      )
    }
    this.waiting.set(element, () => this.consider(element, false))
    this.io.observe(element)
  }

  private addEntry(host: Element, media: boolean, spec: ElementSpec, forced: boolean): void {
    if (this.entries.has(host)) return
    const preset = spec.preset ?? inheritedPreset(host) ?? this.resolved.preset
    const entry: Entry = {
      host,
      media,
      spec,
      preset,
      forced,
      state: 'pending',
      overlay: null,
      container: null,
      timer: null,
      guard: null,
      hideTimer: null,
      fadeTimer: null,
      shownAt: 0,
      cleanup: [],
    }
    this.entries.set(host, entry)
    this.stats.total++

    const delay = this.resolved.delay
    if (delay <= 0) this.paint(entry)
    else entry.timer = setTimeout(() => this.paint(entry), delay)

    if (this.resolved.maxWait > 0) {
      entry.guard = setTimeout(() => this.finish(entry), this.resolved.maxWait + delay)
    }

    if (media) {
      const done = () => this.finish(entry)
      host.addEventListener('load', done, { once: true })
      host.addEventListener('error', done, { once: true })
      entry.cleanup.push(() => {
        host.removeEventListener('load', done)
        host.removeEventListener('error', done)
      })
    }
  }

  private paint(entry: Entry): void {
    if (entry.state !== 'pending') return
    const host = entry.host
    if (!host.isConnected) {
      this.teardown(entry, true)
      return
    }
    if (entry.media) {
      if (isLoadedMedia(host) && !entry.forced) {
        this.finish(entry)
        return
      }
    } else if (!entry.forced && hasRealContent(host)) {
      this.finish(entry)
      return
    }

    const overlay = buildOverlay({
      host,
      spec: entry.spec,
      media: entry.media,
      preset: entry.preset,
      theme: this.themeOf(host),
    })
    if (entry.media) this.mountMedia(entry, overlay)
    else this.mountContainer(entry, overlay)

    entry.overlay = overlay
    entry.state = 'shown'
    entry.shownAt = now()
    this.stats.shown++

    if (this.resolved.debug) overlay.setAttribute('data-skl-debug', '')
    // Force a style flush so the fade-in transition always runs, even when
    // requestAnimationFrame is throttled in a background tab.
    void overlay.offsetWidth
    overlay.dataset.sklShow = '1'
    this.resolved.onShow?.(host)
  }

  private mountContainer(entry: Entry, overlay: HTMLElement): void {
    const host = entry.host as HTMLElement
    host.classList.add('skl-host')
    host.dataset.sklShape = entry.spec.shape
    host.dataset.sklState = 'loading'
    host.appendChild(overlay)

    if (entry.spec.height) {
      entry.prevMinHeight = host.style.minHeight
      host.style.minHeight = `${entry.spec.height}px`
    } else if (overlay.dataset.sklLayout !== 'mirror') {
      // Reserve the skeleton's own height so an empty container never collapses
      // and the page does not jump when the real content arrives.
      const reserved = this.measure(overlay)
      if (reserved > 8) {
        const current = host.getBoundingClientRect().height
        if (reserved > current + 2) {
          entry.prevMinHeight = host.style.minHeight
          host.style.minHeight = `${Math.ceil(reserved)}px`
        }
      }
    }

    if (entry.spec.shape === 'auto' && typeof ResizeObserver !== 'undefined') {
      const ro = new ResizeObserver(() => this.repaint(entry))
      ro.observe(host)
      entry.cleanup.push(() => ro.disconnect())
    }
  }

  private measure(overlay: HTMLElement): number {
    const host = overlay.parentElement as HTMLElement | null
    overlay.dataset.sklMeasure = ''
    if (host && host.clientWidth > 0) overlay.style.width = `${host.clientWidth}px`
    const height = overlay.getBoundingClientRect().height
    overlay.style.removeProperty('width')
    delete overlay.dataset.sklMeasure
    return height
  }

  private mountMedia(entry: Entry, overlay: HTMLElement): void {
    const host = entry.host as HTMLElement
    // <picture> is an inline wrapper with no useful box of its own; mount the
    // overlay on the element that actually lays the media out.
    let parent = host.parentElement
    while (parent && parent.tagName === 'PICTURE') parent = parent.parentElement
    if (!parent) return
    let position = ''
    try {
      position = getComputedStyle(parent).position
    } catch {
      position = 'static'
    }
    if (position === 'static') {
      entry.prevParentPosition = parent.style.position
      parent.style.position = 'relative'
      overlay.dataset.sklPatched = '1'
    }
    parent.appendChild(overlay)
    entry.container = parent

    entry.prevVisibility = host.style.visibility
    host.style.visibility = 'hidden'

    const sync = () => {
      if (!overlay.isConnected) return
      const parentRect = parent.getBoundingClientRect()
      const rect = host.getBoundingClientRect()
      overlay.style.left = `${rect.left - parentRect.left - parent.clientLeft}px`
      overlay.style.top = `${rect.top - parentRect.top - parent.clientTop}px`
      overlay.style.width = `${rect.width}px`
      overlay.style.height = `${rect.height}px`
    }
    sync()

    if (typeof ResizeObserver !== 'undefined') {
      const ro = new ResizeObserver(sync)
      ro.observe(host)
      ro.observe(parent)
      entry.cleanup.push(() => ro.disconnect())
    }
    if (typeof window !== 'undefined') {
      window.addEventListener('resize', sync)
      entry.cleanup.push(() => window.removeEventListener('resize', sync))
    }
    entry.cleanup.push(() => {
      if (overlay.dataset.sklPatched) parent.style.position = entry.prevParentPosition ?? ''
      if (entry.prevVisibility !== undefined) host.style.visibility = entry.prevVisibility
    })
  }

  private repaint(entry: Entry): void {
    if (entry.state !== 'shown' || !entry.overlay || !entry.overlay.isConnected) return
    const overlay = buildOverlay({
      host: entry.host,
      spec: entry.spec,
      media: entry.media,
      preset: entry.preset,
      theme: this.themeOf(entry.host),
    })
    overlay.dataset.sklShow = '1'
    if (this.resolved.debug) overlay.setAttribute('data-skl-debug', '')
    entry.overlay.replaceWith(overlay)
    entry.overlay = overlay
  }

  private finish(entry: Entry): void {
    if (entry.state === 'done') return
    const wasShown = entry.state === 'shown'
    entry.state = 'done'
    this.clearTimers(entry)

    const wait = wasShown ? Math.max(0, this.resolved.minVisible - (now() - entry.shownAt)) : 0
    if (!entry.overlay) {
      this.teardown(entry, false)
      return
    }
    entry.hideTimer = setTimeout(() => this.teardown(entry, false), wait)
  }

  private teardown(entry: Entry, immediate: boolean): void {
    this.entries.delete(entry.host)
    this.clearTimers(entry)
    for (const fn of entry.cleanup) {
      try {
        fn()
      } catch {
        /* ignore */
      }
    }
    entry.cleanup = []

    const host = entry.host as HTMLElement
    if (entry.prevMinHeight !== undefined) host.style.minHeight = entry.prevMinHeight
    host.classList.remove('skl-host')

    if (!entry.overlay) {
      if (host.dataset.sklState === 'loading') delete host.dataset.sklState
      delete host.dataset.sklShape
      return
    }

    const overlay = entry.overlay
    host.dataset.sklState = 'done'
    const cleanup = () => {
      overlay.remove()
      if (host.dataset.sklState === 'done') delete host.dataset.sklState
      delete host.dataset.sklShape
      overlay.remove()
    }

    if (immediate || this.prefersReducedMotion()) {
      cleanup()
    } else {
      overlay.dataset.sklShow = '0'
      entry.fadeTimer = setTimeout(cleanup, 220)
    }

    this.stats.hidden++
    this.resolved.onHide?.(host)
    if (this.started) setTimeout(() => this.scan(host), 0)
  }

  private themeOf(host: Element): Theme {
    return inheritedTheme(host) ?? this.resolved.theme
  }

  private prefersReducedMotion(): boolean {
    if (!this.resolved.respectReducedMotion || typeof matchMedia !== 'function') return false
    try {
      return matchMedia('(prefers-reduced-motion: reduce)').matches
    } catch {
      return false
    }
  }

  private clearTimers(entry: Entry): void {
    if (entry.timer) clearTimeout(entry.timer)
    if (entry.guard) clearTimeout(entry.guard)
    if (entry.hideTimer) clearTimeout(entry.hideTimer)
    entry.timer = null
    entry.guard = null
    entry.hideTimer = null
  }
}

export { normalizePreset }
export type { Shape }
