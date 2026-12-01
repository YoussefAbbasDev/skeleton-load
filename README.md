<div align="center">

# skeleton-load

**Loading states that look like the page they replace.**

One script tag. Every image and video gets a skeleton automatically. Everything else takes one attribute.

`~8 kB gzip` · `zero dependencies` · `TypeScript` · `MIT`

</div>

---

## Why

Most skeleton libraries ask you to rebuild your layout as grey boxes by hand, and most of them still shift when the real content lands.

`skeleton-load` takes the opposite approach:

- **Media is automatic.** Every `<img>`, `<video>` and `<iframe>` is detected, covered with a shimmer, and its exact box is preserved — so the page never jumps when the file arrives.
- **Containers take one attribute.** Mark a region with `data-skeleton`, and the engine paints the right shape inside it.
- **No guessing.** It never invents skeletons for content that already exists. You stay in control.
- **Timing is designed.** Fast loads never flash (120 ms delay), short skeletons stay on screen long enough to read (300 ms minimum), and there is a safety valve so nothing can hang forever.

---

## Demo

The repository ships with a full demo: product grid, dashboard, editorial page and an SPA with client-side navigation.

```bash
git clone <repo>
cd skeleton-load
npm install
npm run build
npm run demo        # http://localhost:4173
```

The demo server intentionally delays its images (`/demo/slow/:id`) so you can watch the skeletons work.

---

## Install

```bash
npm install skeleton-load
```

Or use the CDN build with no build step:

```html
<script src="https://cdn.jsdelivr.net/npm/skeleton-load/dist/skeleton-load.auto.js" defer></script>
```

That single line starts the engine on `DOMContentLoaded` and covers every image, video and iframe on the page.

---

## The whole integration, in three lines

```html
<script src="https://cdn.jsdelivr.net/npm/skeleton-load/dist/skeleton-load.auto.js" defer></script>

<main data-skeleton="auto">
  <img src="/hero.jpg" alt="Hero">        <!-- automatic -->
  <section id="products"></section>       <!-- skeleton via auto -->
</main>
```

### What is automatic

| Element | What happens |
| --- | --- |
| `<img>` | Shimmer appears over the image box until `load` / `error`. |
| `<video>` | Shimmer until the first frame is ready. |
| `<iframe>` | Shimmer until the frame finishes loading. |

Lazy media (`loading="lazy"`) is only painted when it is close to the viewport.

### What needs an attribute

Anything that is not media — cards, product grids, tables, text, charts — gets a deterministic shape from one attribute:

```html
<div id="products" data-skeleton="grid" data-skeleton-cols="3" data-skeleton-count="6"></div>
```

---

## Element API

### Shapes

| `data-skeleton` | Result |
| --- | --- |
| `auto` | Mirrors the real children of the container, or falls back to stacked blocks when empty. Best default. |
| `card` | Media block + title + two lines + footer. |
| `grid` | A grid of card cells. Pair with `data-skeleton-cols` and `data-skeleton-count`. |
| `list` | Rows with an avatar and two lines. Pair with `data-skeleton-count`. |
| `text` | N paragraphs of lines. Pair with `data-skeleton-lines`. |
| `table` | Faithful table: header, avatar + two-line owner cell, three data cells. |
| `media` | A single aspect-ratio media block. |
| `avatar` | A centred circle. |
| `chart` | A bar chart silhouette. |
| `profile` | Avatar + two centred lines. |
| `off` | Opt the subtree out completely. |

### Attributes

| Attribute | Applies to | Description |
| --- | --- | --- |
| `data-skeleton="<shape>"` | any element | The shape to paint. `""` / `"true"` / `"1"` mean `auto`. |
| `data-skeleton-state="loading"` | any element | Force the skeleton on, even if the element has content. |
| `data-skeleton-state="done"` | any element | Reveal immediately and remove the skeleton. |
| `data-skeleton-preset="shimmer\|pulse\|static"` | any element | Override the animation for this subtree. Inherited. |
| `data-skeleton-theme="light\|dark\|auto"` | any element | Override tone detection. |
| `data-skeleton-lines="3"` | text / list | Number of lines (1–12). |
| `data-skeleton-count="6"` | grid / list / table | Number of repeated rows or cells (1–24). |
| `data-skeleton-cols="3"` | grid | Grid columns (1–6). |
| `data-skeleton-ratio="16/9"` | card / grid / media | Aspect ratio of the media block. |
| `data-skeleton-h="250"` | any element | Reserve a minimum height in px while loading. |
| `data-skeleton-radius="12"` | any element | Override the placeholder corner radius in px. |
| `data-skeleton-depth="2"` | auto | Mirror two levels of children instead of one. |
| `data-skeleton-skip` | any element | Never skeleton this element or its subtree. |
| `data-skeleton-lazy="true"` | media | Treat the media as lazy even without `loading="lazy"`. |

### Driving it from your own state

The attribute you set is the attribute the engine listens to. Practically, that means a single boolean in your app maps to a single attribute:

```html
<div id="panel" data-skeleton="card" data-skeleton-state="loading"></div>
```

```js
const panel = document.getElementById('panel')
panel.setAttribute('data-skeleton-state', data ? 'done' : 'loading')
```

The engine observes the attribute. No `refresh()` call is required.

---

## JavaScript API

```js
import { startSkeleton, skeletonLoad } from 'skeleton-load'

startSkeleton({ preset: 'pulse', delay: 100 })

// later
skeletonLoad.hide(element)
skeletonLoad.refresh(newSection)
skeletonLoad.setPreset('static')
```

Or take full control with an isolated instance:

```js
import { createSkeletonLoad } from 'skeleton-load'

const engine = createSkeletonLoad({
  preset: 'shimmer',
  delay: 120,
  onShow: (el) => console.log('skeleton on', el),
})

engine.start()
engine.show(document.querySelector('#zone'))
engine.hide(document.querySelector('#zone'))
engine.stop()
engine.destroy()
```

### `SkeletonOptions`

| Option | Default | Description |
| --- | --- | --- |
| `preset` | `"shimmer"` | `shimmer`, `pulse` or `static`. |
| `theme` | `"auto"` | `auto` derives the tone from the nearest opaque background; `light` / `dark` force it. |
| `delay` | `120` | Don't paint for loads faster than this (ms). Prevents flashing. |
| `minVisible` | `300` | Once painted, keep it visible at least this long (ms). |
| `maxWait` | `5000` | Safety net; force the skeleton to end after this long. `0` disables. |
| `autoMedia` | `true` | Automatically skeleton `<img>`, `<video>` and `<iframe>`. |
| `observe` | `true` | Watch the DOM for late content and SPA navigation. |
| `css` | `true` | Inject the stylesheet. Set `false` if you import `skeleton-load/styles.css`. |
| `nonce` | `""` | CSP nonce for the injected `<style>` tag. |
| `root` | `document` | Scan a subtree instead of the whole document. |
| `debug` | `false` | Outline every skeleton and log matches. |
| `respectReducedMotion` | `true` | Honour `prefers-reduced-motion` and `prefers-reduced-data`. |
| `onShow` | — | Called when a skeleton becomes visible. |
| `onHide` | — | Called when a skeleton is removed. |

You can also configure the auto build from the page:

```html
<script>
  window.SKELETON_LOAD_CONFIG = { preset: 'pulse', delay: 150 }
</script>
<script src="/dist/skeleton-load.auto.js" defer></script>
```

Set `autoStart: false` to load the runtime without starting it.

---

## React

```tsx
import { Skeleton } from 'skeleton-load/react'

export function Product({ product, loading }: Props) {
  return (
    <Skeleton loading={loading} shape="card" ratio="4/3" height={320}>
      <article className="product">
        <img src={product.image} alt={product.name} />
        <h3>{product.name}</h3>
      </article>
    </Skeleton>
  )
}
```

| Prop | Type | Description |
| --- | --- | --- |
| `loading` | `boolean` | When `true`, the skeleton is shown. |
| `shape` | `Shape` | Defaults to `auto`. |
| `preset` | `Preset` | Per-element animation. |
| `lines` / `ratio` / `height` | `number` / `string` / `number` | Same as the data attributes. |
| `as` | `ElementType` | Rendered element. Defaults to `div`. |

`useSkeleton(loading, options)` returns the raw attributes when you don't want a wrapper:

```tsx
import { useSkeleton } from 'skeleton-load/react'

function Panel({ loading, children }) {
  const attrs = useSkeleton(loading, { shape: 'list', lines: 4 })
  return <section {...attrs}>{children}</section>
}
```

`startSkeleton()` is available if you want to boot the engine without rendering a `Skeleton`.

---

## Next.js

The React adapter is all you need — the engine boots on mount and injects the stylesheet itself:

```tsx
// app/products/page.tsx
'use client'
import { Skeleton } from 'skeleton-load/react'

export default function Products({ products, loading }: Props) {
  return (
    <Skeleton loading={loading} shape="grid" ratio="4/3" height={360}>
      {products.map((p) => <ProductCard key={p.id} product={p} />)}
    </Skeleton>
  )
}
```

For static exports or custom HTML pipelines you can also wrap the config:

```js
// next.config.mjs
import { withSkeleton } from 'skeleton-load/next'

export default withSkeleton({}, { preset: 'shimmer', delay: 120 })
```

> `withSkeleton` injects the runtime into HTML emitted through webpack. On the App Router, prefer the component above — it works with streaming and does not depend on the HTML build step.

---

## Vue / Nuxt

```ts
// main.ts
import { createApp } from 'vue'
import { SkeletonLoad } from 'skeleton-load/vue'
import App from './App.vue'

createApp(App).use(SkeletonLoad).mount('#app')
```

```vue
<template>
  <Skeleton :loading="pending" shape="grid" :lines="3" :height="280">
    <ProductCard v-for="p in products" :key="p.id" :product="p" />
  </Skeleton>
</template>
```

Props: `loading`, `shape`, `preset`, `lines`, `ratio`, `height`, `tag`.

For Nuxt, register the plugin client-side (`plugins/skeleton.client.ts`) so the engine never runs during SSR.

---

## Vite

```ts
// vite.config.ts
import { defineConfig } from 'vite'
import { skeletonLoad } from 'skeleton-load/vite'

export default defineConfig({
  plugins: [
    skeletonLoad({
      preset: 'shimmer',
      delay: 120,
      autoMark: true,
    }),
  ],
})
```

The plugin injects the critical CSS into `index.html`, inlines the runtime, and adds the config object. Options: `preset`, `theme`, `delay`, `minVisible`, `maxWait`, `autoMedia`, `observe`, `debug`, `runtime` (`"inline" | "external" | "none"`), `src`, `css`, `nonce`, `autoMark`.

---

## Webpack

```js
// webpack.config.js
const { SkeletonLoadPlugin } = require('skeleton-load/webpack')

module.exports = {
  plugins: [new SkeletonLoadPlugin({ preset: 'shimmer', autoMark: true })],
}
```

It hooks `processAssets` and injects the same snippet into every emitted `.html` asset. Idempotent.

---

## CSS

Import the stylesheet once if you disabled runtime injection:

```js
import 'skeleton-load/styles.css'
```

### Presets

| Preset | Look |
| --- | --- |
| `shimmer` | A highlight sweeps across every block. Default. |
| `pulse` | Blocks fade in and out together. |
| `static` | No animation; a calm grey block. |

### Design tokens

Every visual is driven by CSS variables on `.skl-overlay`, so you can retheme without touching the JS:

```css
.skl-overlay {
  --skl-base: rgba(17, 20, 28, 0.1);
  --skl-highlight: rgba(255, 255, 255, 0.72);
  --skl-surface: #ffffff;
  --skl-border: rgba(17, 20, 28, 0.08);
  --skl-line: rgba(17, 20, 28, 0.08);
  --skl-solid: #f1f1f6;
  --skl-radius: 8px;
  --skl-gap: 10px;
}

/* Or scope it to one region */
.dark-panel .skl-overlay {
  --skl-base: rgba(255, 255, 255, 0.12);
  --skl-highlight: rgba(255, 255, 255, 0.24);
}
```

The engine detects whether the surface behind an element is light or dark and sets `data-skl-tone="dark"` automatically, so skeletons stay visible on dark themes without configuration.

---

## CLI

```bash
npx skeleton-load init
npx skeleton-load record http://localhost:3000
npx skeleton-load inject --dir dist
```

- **`init`** detects Next, Vite, Nuxt, React or plain HTML and prints the exact setup for your project.
- **`record`** starts a tiny dev server; paste one line into DevTools, then click any element on your page to copy the right `data-skeleton` snippet. It works on any site, including production.
- **`inject`** adds the runtime and CSS to every built `.html` file. Idempotent — safe to re-run after a rebuild.

---

## How it avoids layout shift

1. Media keeps its intrinsic box. The overlay is positioned over the `<img>` and never affects layout.
2. Empty containers are measured: the engine paints the skeleton off-screen, reads its natural height, and reserves it as `min-height` on the host. When the content arrives, the reserved height is removed and the reveal happens in place.
3. Content is hidden with `visibility`, not `display`, so the layout is already correct while the skeleton plays.
4. `delay` prevents a skeleton from flashing on warm caches; `minVisible` prevents a jarring sub-frame appearance.

Measured in the bundled demo: shop `CLS ≈ 0.019`, dashboard `CLS ≈ 0.011` — both well under the "good" threshold of 0.1.

---

## Accessibility & performance

- Overlays are `aria-hidden` and `pointer-events: none`; screen readers never see them.
- `prefers-reduced-motion: reduce` disables the shimmer and the reveal animation.
- `prefers-reduced-data: reduce` drops the shimmer gradient.
- Animations pause when the tab is hidden.
- `forced-colors` mode falls back to `CanvasText`.
- Nothing runs until the DOM is ready; the engine is a single shared instance (`Symbol.for('skeleton-load:default')`), so multiple bundles on one page never double-paint.

## Browser support

Chrome/Edge 88+, Firefox 89+, Safari 15.4+ (anything with `color-mix` and `ResizeObserver`). Older browsers get a flat grey skeleton instead of a gradient.

---

## Development

```bash
npm install
npm run build       # prebuild → tsup → postbuild (IIFE + CLI + CSS)
npm test            # 16 engine tests in jsdom
npm run typecheck
npm run size
npm run demo
```

Architecture:

- `src/core/` — engine, config, shape builders, singleton, generated CSS.
- `src/react`, `src/vue`, `src/next` — thin adapters over the same engine.
- `src/plugins/` — Vite/Webpack injection; they embed a prebuilt IIFE runtime.
- `src/cli/` — `init`, `inject`, `record`.
- `demo/` — the four-page demo and a static server with artificial latency.

Build order matters: `scripts/prebuild.mjs` generates `src/core/css.generated.ts` and `src/plugins/runtime.generated.ts` before `tsup` compiles.

## Publishing

```bash
npm login
npm publish
```

`prepublishOnly` runs the build and the test suite first.

## License

MIT © youss
