import { minifyCss } from '../core/minify'
import { cssText } from '../core/style'
import type { Preset, Theme } from '../core/types'
import runtimeCode from './runtime.generated'

export interface SkeletonLoadPluginOptions {
  /** Global animation style. Default: `shimmer`. */
  preset?: Preset
  theme?: Theme
  delay?: number
  minVisible?: number
  maxWait?: number
  autoMedia?: boolean
  observe?: boolean
  debug?: boolean
  /** `inline` (default) ships the runtime inside the HTML, `external` points to a file, `none` only injects CSS. */
  runtime?: 'inline' | 'external' | 'none'
  /** URL for `runtime: 'external'`. */
  src?: string
  /** Inject the critical stylesheet. Default: `true`. */
  css?: boolean
  /** CSP nonce for the injected `<style>` / `<script>` tags. */
  nonce?: string
  /** Add `data-skeleton="auto"` to `<main>` when it has no skeleton attribute yet. */
  autoMark?: boolean
}

export interface HtmlTagDescriptor {
  tag: string
  attrs?: Record<string, string | boolean>
  children?: string
  injectTo?: 'head' | 'head-prepend' | 'body' | 'body-prepend'
}

export interface SkeletonVitePlugin {
  name: string
  enforce: 'post'
  transformIndexHtml(
    html: string,
  ): HtmlTagDescriptor[] | { html: string; tags: HtmlTagDescriptor[] }
}

function configJson(options: SkeletonLoadPluginOptions): string {
  const config: Record<string, unknown> = {}
  const keys: (keyof SkeletonLoadPluginOptions)[] = [
    'preset',
    'theme',
    'delay',
    'minVisible',
    'maxWait',
    'autoMedia',
    'observe',
    'debug',
  ]
  for (const key of keys) {
    const value = options[key]
    if (value !== undefined) config[key] = value
  }
  return JSON.stringify(config)
}

function markMain(html: string): string {
  return html.replace(/<main(\s[^>]*)?>/i, (match) => {
    if (/data-skeleton/i.test(match)) return match
    return match.replace('<main', '<main data-skeleton="auto"')
  })
}

export function skeletonLoad(options: SkeletonLoadPluginOptions = {}): SkeletonVitePlugin {
  const runtime = options.runtime ?? 'inline'
  const nonce: Record<string, string> = options.nonce ? { nonce: options.nonce } : {}

  return {
    name: 'skeleton-load',
    enforce: 'post',
    transformIndexHtml(html) {
      const tags: HtmlTagDescriptor[] = []

      if (options.css !== false) {
        tags.push({
          tag: 'style',
          attrs: { 'data-skeleton-load': '', ...nonce },
          children: minifyCss(cssText),
          injectTo: 'head-prepend',
        })
      }

      if (options.debug) {
        tags.push({
          tag: 'script',
          children: `document.documentElement.setAttribute('data-skl-debug','')`,
          injectTo: 'head-prepend',
        })
      }

      if (runtime !== 'none') {
        tags.push({
          tag: 'script',
          attrs: nonce,
          children: `window.SKELETON_LOAD_CONFIG=Object.assign({},window.SKELETON_LOAD_CONFIG,${configJson(options)})`,
          injectTo: 'head-prepend',
        })
        tags.push({
          tag: 'script',
          attrs: runtime === 'external' ? { src: options.src ?? '/skeleton-load.auto.js', defer: true, ...nonce } : nonce,
          children: runtime === 'inline' ? runtimeCode : undefined,
          injectTo: 'body-prepend',
        })
      }

      return { html: options.autoMark ? markMain(html) : html, tags }
    },
  }
}

export default skeletonLoad
