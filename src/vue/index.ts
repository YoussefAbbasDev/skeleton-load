import {
  defineComponent,
  h,
  onBeforeUnmount,
  onMounted,
  watch,
  type App,
  type PropType,
  type VNode,
} from 'vue'
import { ensureStarted, getEngine } from '../core/singleton'
import type { Preset, Shape } from '../core/types'

export const Skeleton = defineComponent({
  name: 'Skeleton',
  props: {
    loading: { type: Boolean, default: false },
    shape: { type: String as PropType<Shape>, default: 'auto' },
    preset: { type: String as PropType<Preset | undefined>, default: undefined },
    lines: { type: Number, default: undefined },
    ratio: { type: String, default: undefined },
    height: { type: Number, default: undefined },
    tag: { type: String, default: 'div' },
  },
  setup(props, { slots, attrs }) {
    let root: HTMLElement | null = null

    const apply = (): void => {
      if (!root) return
      root.setAttribute('data-skeleton', props.shape)
      root.setAttribute('data-skeleton-state', props.loading ? 'loading' : 'done')
      if (props.preset) root.setAttribute('data-skeleton-preset', props.preset)
      else root.removeAttribute('data-skeleton-preset')
      if (props.lines != null) root.setAttribute('data-skeleton-lines', String(props.lines))
      if (props.ratio) root.setAttribute('data-skeleton-ratio', props.ratio)
      if (props.height != null) root.setAttribute('data-skeleton-h', String(props.height))
      ensureStarted()
      getEngine().refresh(root)
    }

    onMounted(apply)
    watch(() => [props.loading, props.shape, props.preset, props.lines, props.ratio, props.height], apply, {
      flush: 'post',
    })
    onBeforeUnmount(() => {
      if (root) getEngine().hide(root)
    })

    return (): VNode =>
      h(
        props.tag,
        {
          ...attrs,
          ref: (node: unknown) => {
            root = (node as HTMLElement) ?? null
          },
        },
        slots.default?.(),
      )
  },
})

export const SkeletonGroup = Skeleton

/** `app.use(SkeletonLoad)` registers `<Skeleton>` / `<SkeletonGroup>` globally. */
export const SkeletonLoad = {
  install(app: App): void {
    ensureStarted()
    app.component('Skeleton', Skeleton)
    app.component('SkeletonGroup', SkeletonGroup)
  },
}

export { ensureStarted, getEngine }
