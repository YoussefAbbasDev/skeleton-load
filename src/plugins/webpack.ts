import { minifyCss } from '../core/minify'
import { cssText } from '../core/style'
import type { SkeletonLoadPluginOptions } from './vite'
import runtimeCode from './runtime.generated'

interface Compilation {
  hooks: {
    processAssets: {
      tap: (options: { name: string; stage?: number }, callback: (assets: Record<string, Source>) => void) => void
    }
  }
  getAsset?: (name: string) => { source: { source: () => string | Buffer } } | undefined
  updateAsset?: (name: string, source: Source) => void
  assets?: Record<string, Source>
}

interface Source {
  source: () => string | Buffer
  size: () => number
}

interface Compiler {
  hooks: { thisCompilation: { tap: (name: string, callback: (compilation: Compilation) => void) => void } }
  webpack?: { sources?: { RawSource: new (value: string) => Source } }
}

interface Stats {
  toJson: (options: { all: boolean; assets: boolean }) => { assets?: Array<{ name: string }> }
}

function configJson(options: SkeletonLoadPluginOptions): string {
  const config: Record<string, unknown> = {}
  for (const key of ['preset', 'theme', 'delay', 'minVisible', 'maxWait', 'autoMedia', 'observe', 'debug'] as const) {
    const value = options[key]
    if (value !== undefined) config[key] = value as unknown
  }
  return JSON.stringify(config)
}

function snippet(options: SkeletonLoadPluginOptions): string {
  const parts: string[] = []
  if (options.css !== false) {
    parts.push(`<style data-skeleton-load>${minifyCss(cssText)}</style>`)
  }
  if ((options.runtime ?? 'inline') !== 'none') {
    parts.push(`<script>window.SKELETON_LOAD_CONFIG=Object.assign({},window.SKELETON_LOAD_CONFIG,${configJson(options)})</script>`)
    if ((options.runtime ?? 'inline') === 'inline') {
      parts.push(`<script>${runtimeCode}</script>`)
    } else {
      parts.push(`<script src="${options.src ?? '/skeleton-load.auto.js'}" defer></script>`)
    }
  }
  if (options.autoMark) {
    return parts.join('')
  }
  return parts.join('')
}

function inject(html: string, code: string): string {
  if (!code) return html
  if (/<\/head>/i.test(html)) return html.replace(/<\/head>/i, `${code}</head>`)
  return `${code}${html}`
}

export class SkeletonLoadPlugin {
  private options: SkeletonLoadPluginOptions
  constructor(options: SkeletonLoadPluginOptions = {}) {
    this.options = options
  }

  apply(compiler: Compiler): void {
    compiler.hooks.thisCompilation.tap('SkeletonLoadPlugin', (compilation) => {
      compilation.hooks.processAssets.tap({ name: 'SkeletonLoadPlugin', stage: 1000 }, (assets) => {
        const code = snippet(this.options)
        for (const name of Object.keys(assets)) {
          if (!name.endsWith('.html')) continue
          const source = assets[name]
          if (!source) continue
          const html = String(source.source())
          const next = inject(
            this.options.autoMark
              ? html.replace(/<main(\s[^>]*)?>/i, (match) =>
                  /data-skeleton/i.test(match) ? match : match.replace('<main', '<main data-skeleton="auto"'),
                )
              : html,
            code,
          )
          if (next === html) continue
          const RawSource = compiler.webpack?.sources?.RawSource
          if (RawSource) {
            assets[name] = new RawSource(next)
          } else if (compilation.updateAsset) {
            compilation.updateAsset(name, { source: () => next, size: () => next.length })
          }
        }
      })
    })
  }
}

export default SkeletonLoadPlugin
export type { SkeletonLoadPluginOptions }
