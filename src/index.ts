export { createSkeletonLoad, ensureStarted, ensureStarted as startSkeleton, getEngine, skeletonLoad } from './core/singleton'
export type { SkeletonEngine } from './core/singleton'
export { normalizePreset, normalizeShape, readSpec } from './core/config'
export { cssText } from './core/style'
export type {
  Preset,
  ResolvedOptions,
  Shape,
  SkeletonController,
  SkeletonOptions,
  SkeletonState,
  Theme,
} from './core/types'
