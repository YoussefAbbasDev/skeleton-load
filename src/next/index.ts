import { SkeletonLoadPlugin, type SkeletonLoadPluginOptions } from '../plugins/webpack'

interface NextConfig {
  webpack?: (config: Record<string, unknown>, context: unknown) => Record<string, unknown>
  [key: string]: unknown
}

/**
 * Adds skeleton-load to a Next.js app (Pages Router and App Router).
 *
 * ```js
 * // next.config.mjs
 * import { withSkeleton } from 'skeleton-load/next'
 * export default withSkeleton({}, { preset: 'shimmer' })
 * ```
 */
export function withSkeleton<T extends NextConfig>(config: T = {} as T, options: SkeletonLoadPluginOptions = {}): T {
  const previous = config.webpack
  return {
    ...config,
    webpack(webpackConfig: Record<string, unknown>, context: unknown) {
      const resolved = previous ? previous(webpackConfig, context) : webpackConfig
      const plugins = Array.isArray(resolved.plugins) ? resolved.plugins.slice() : []
      plugins.push(new SkeletonLoadPlugin(options))
      return { ...resolved, plugins }
    },
  }
}

export type { SkeletonLoadPluginOptions }
export default withSkeleton
