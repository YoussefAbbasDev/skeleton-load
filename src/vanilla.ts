import { ensureStarted, getEngine } from './core/singleton'
import type { Preset, SkeletonOptions } from './core/types'

interface WindowConfig extends SkeletonOptions {
  autoStart?: boolean
}

declare global {
  interface Window {
    SKELETON_LOAD_CONFIG?: WindowConfig
    SkeletonLoad?: {
      engine: ReturnType<typeof getEngine>
      start: (options?: SkeletonOptions) => ReturnType<typeof getEngine>
      stop: () => void
      refresh: (root?: ParentNode) => void
      setPreset: (preset: Preset) => void
      show: (element: Element) => void
      hide: (element: Element) => void
    }
  }
}

const config: WindowConfig = typeof window !== 'undefined' ? (window.SKELETON_LOAD_CONFIG ?? {}) : {}

function boot(): void {
  if (config.autoStart === false) return
  ensureStarted(config)
}

if (typeof document !== 'undefined') {
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot, { once: true })
  } else {
    boot()
  }
}

if (typeof window !== 'undefined') {
  const engine = getEngine(config)
  window.SkeletonLoad = {
    engine,
    start(options?: SkeletonOptions) {
      return ensureStarted(options)
    },
    stop() {
      engine.stop()
    },
    refresh(root?: ParentNode) {
      engine.refresh(root)
    },
    setPreset(preset: Preset) {
      engine.setPreset(preset)
    },
    show(element: Element) {
      engine.show(element)
    },
    hide(element: Element) {
      engine.hide(element)
    },
  }
}

export { ensureStarted, getEngine }
