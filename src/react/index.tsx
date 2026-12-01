import { createElement, forwardRef, useEffect, useLayoutEffect, useRef } from 'react'
import type { ElementType, HTMLAttributes, ReactNode, Ref } from 'react'
import { ensureStarted, getEngine } from '../core/singleton'
import type { Preset, Shape } from '../core/types'

type DataAttributes = {
  'data-skeleton'?: Shape
  'data-skeleton-state'?: 'loading' | 'done'
  'data-skeleton-preset'?: Preset
  'data-skeleton-lines'?: number
  'data-skeleton-ratio'?: string
  'data-skeleton-h'?: number
}

export interface SkeletonProps extends Omit<HTMLAttributes<HTMLElement>, 'children'>, DataAttributes {
  /** When true the skeleton is displayed; when false the real content is revealed. */
  loading?: boolean
  /** Shape used while loading. Default: `auto` (mirrors the real layout). */
  shape?: Shape
  /** Global animation style. */
  preset?: Preset
  /** Number of lines for `text` / `list` shapes. */
  lines?: number
  /** Aspect ratio for `card` / `media`, e.g. `"16/9"`. */
  ratio?: string
  /** Reserved height in px while the content has not arrived. */
  height?: number
  /** Rendered element. Default: `div`. */
  as?: ElementType
  children?: ReactNode
}

const useIsomorphicLayoutEffect = typeof window !== 'undefined' ? useLayoutEffect : useEffect

function mergeRefs<T>(...refs: Array<Ref<T> | undefined>): (value: T | null) => void {
  return (value: T | null) => {
    for (const ref of refs) {
      if (!ref) continue
      if (typeof ref === 'function') ref(value)
      else (ref as { current: T | null }).current = value
    }
  }
}

export const Skeleton = forwardRef<HTMLElement, SkeletonProps>(function Skeleton(props, forwardedRef) {
  const {
    loading = false,
    shape = 'auto',
    preset,
    lines,
    ratio,
    height,
    as: Tag = 'div',
    children,
    ...rest
  } = props

  const localRef = useRef<HTMLElement | null>(null)

  useIsomorphicLayoutEffect(() => {
    ensureStarted()
    if (localRef.current) getEngine().refresh(localRef.current)
  }, [])

  useEffect(() => {
    const element = localRef.current
    if (!element) return
    element.setAttribute('data-skeleton-state', loading ? 'loading' : 'done')
    getEngine().refresh(element)
  }, [loading, shape, preset, lines, ratio, height])

  return createElement(
    Tag,
    {
      ref: mergeRefs(localRef, forwardedRef as Ref<HTMLElement>),
      'data-skeleton': shape,
      'data-skeleton-state': loading ? 'loading' : 'done',
      'data-skeleton-preset': preset,
      'data-skeleton-lines': lines,
      'data-skeleton-ratio': ratio,
      'data-skeleton-h': height,
      ...rest,
    },
    children,
  )
})

/** Readable alias when a wrapper groups several loading areas. */
export const SkeletonGroup = Skeleton

export interface UseSkeletonOptions {
  shape?: Shape
  preset?: Preset
  lines?: number
  ratio?: string
  height?: number
}

/**
 * Spreads the right data attributes on any element, for when a wrapper
 * component is not wanted.
 */
export function useSkeleton(
  loading: boolean,
  options: UseSkeletonOptions = {},
): Record<string, string | number | undefined> {
  return {
    'data-skeleton': options.shape ?? 'auto',
    'data-skeleton-state': loading ? 'loading' : 'done',
    'data-skeleton-preset': options.preset,
    'data-skeleton-lines': options.lines,
    'data-skeleton-ratio': options.ratio,
    'data-skeleton-h': options.height,
  }
}

/** Starts the shared engine without rendering anything. */
export function startSkeleton(): void {
  ensureStarted()
}
