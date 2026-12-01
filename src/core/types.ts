export type Preset = 'shimmer' | 'pulse' | 'static'

export type Theme = 'auto' | 'light' | 'dark'

export type Shape =
  | 'auto'
  | 'card'
  | 'grid'
  | 'list'
  | 'text'
  | 'table'
  | 'media'
  | 'avatar'
  | 'chart'
  | 'profile'
  | 'off'

export interface SkeletonOptions {
  /** Animation style for the whole site. Default: `shimmer`. */
  preset?: Preset
  /** Colour universe. `auto` derives everything from the current text colour. */
  theme?: Theme
  /** Don't flash a skeleton for loads faster than this (ms). Default: 120. */
  delay?: number
  /** Once shown, keep it on screen at least this long (ms). Default: 300. */
  minVisible?: number
  /** Safety net: force a skeleton to end after this long (ms). 0 disables. Default: 5000. */
  maxWait?: number
  /** Automatically skeleton every <img>, <video> and <iframe>. Default: true. */
  autoMedia?: boolean
  /** Watch the DOM for SPA navigation and late content. Default: true. */
  observe?: boolean
  /** Inject the stylesheet automatically. Default: true. */
  css?: boolean
  /** CSP nonce used for the injected <style> tag. */
  nonce?: string
  /** Element/document to scan instead of the whole document. */
  root?: ParentNode | null
  /** Outline every skeleton and log what was matched. Default: false. */
  debug?: boolean
  /** Respect prefers-reduced-motion / prefers-reduced-data. Default: true. */
  respectReducedMotion?: boolean
  /** Called when a skeleton becomes visible. */
  onShow?: (element: Element) => void
  /** Called when a skeleton is removed. */
  onHide?: (element: Element) => void
}

export interface ResolvedOptions extends Required<Omit<SkeletonOptions, 'root' | 'onShow' | 'onHide'>> {
  root: ParentNode | null
  onShow?: (element: Element) => void
  onHide?: (element: Element) => void
}

export interface ElementSpec {
  shape: Shape
  /** `data-skeleton-state="loading" | "done"` */
  state: 'loading' | 'done' | null
  /** Optional animation override for this element. */
  preset: Preset | null
  /** Number of lines for text/list shapes. */
  lines: number
  /** Aspect ratio override, e.g. `16/9`. */
  ratio: string | null
  /** Number of repeated cards for grid/fallback shapes. */
  count: number
  /** Columns for the grid fallback. */
  cols: number
  /** Reserved height in px while the real content has not arrived. */
  height: number | null
  /** Corer radius override in px. */
  radius: number | null
}

export type SkeletonState = 'loading' | 'done'

export interface SkeletonController {
  start(): SkeletonController
  stop(): SkeletonController
  refresh(root?: ParentNode): SkeletonController
  update(options: SkeletonOptions): SkeletonController
  setPreset(preset: Preset): SkeletonController
  /** Manually turn an element into a skeleton. */
  show(element: Element): SkeletonController
  /** Manually reveal an element and remove its skeleton. */
  hide(element: Element): SkeletonController
  destroy(): void
  readonly options: ResolvedOptions
}
