import { SkeletonEngine } from './engine'
import type { SkeletonOptions } from './types'

const KEY = Symbol.for('skeleton-load:default')

interface GlobalBag {
  engine?: SkeletonEngine
}

function bag(): GlobalBag {
  const root = globalThis as unknown as Record<symbol, GlobalBag>
  if (!root[KEY]) root[KEY] = {}
  return root[KEY] as GlobalBag
}

/**
 * Returns the process-wide engine. Bundlers, React, Vue and the vanilla script
 * all share one instance, so nothing is double-initialised on a page.
 */
export function getEngine(options?: SkeletonOptions): SkeletonEngine {
  const holder = bag()
  if (!holder.engine) holder.engine = new SkeletonEngine(options)
  else if (options) holder.engine.update(options)
  return holder.engine
}

/** Starts the shared engine if it is not running yet. */
export function ensureStarted(options?: SkeletonOptions): SkeletonEngine {
  const engine = getEngine(options)
  return engine.start()
}

export function createSkeletonLoad(options?: SkeletonOptions): SkeletonEngine {
  return new SkeletonEngine(options)
}

/** Convenience facade used by the CDN / <script> build. */
export const skeletonLoad = {
  start(options?: SkeletonOptions): SkeletonEngine {
    return ensureStarted(options)
  },
  stop(): SkeletonEngine {
    return getEngine().stop()
  },
  refresh(root?: ParentNode): SkeletonEngine {
    return getEngine().refresh(root)
  },
  update(options: SkeletonOptions): SkeletonEngine {
    return getEngine().update(options)
  },
  setPreset(preset: NonNullable<SkeletonOptions['preset']>): SkeletonEngine {
    return getEngine().setPreset(preset)
  },
  show(element: Element): SkeletonEngine {
    return getEngine().show(element)
  },
  hide(element: Element): SkeletonEngine {
    return getEngine().hide(element)
  },
  get engine(): SkeletonEngine {
    return getEngine()
  },
}

export type { SkeletonEngine }
