<div align="center">

# skeleton-load

**Loading states that look like the page they replace.**

Images and video are automatic. Everything else takes one attribute.

`≈8 kB gzip` · `zero dependencies` · `TypeScript` · `MIT`

</div>

---

## The idea

Most skeleton screens are hand-built grey boxes that don't match the content, and most of them still shift the page when the real content arrives.

`skeleton-load` does three things instead:

1. **Media is automatic.** Every `<img>`, `<video>` and `<iframe>` is detected, covered with a placeholder, and keeps its exact box — so nothing jumps when the file lands.
2. **Containers take one attribute.** Mark a region with `data-skeleton`, and the engine paints the right shape inside it.
3. **It never guesses.** It won't invent a skeleton for content that already exists. You stay in control, and the result stays predictable.

Timing is part of the design too: fast loads never flash, short skeletons stay on screen long enough to read, and there's a safety valve so nothing can hang forever.

---

## Quick start

### Script tag

```html
<script src="https://cdn.jsdelivr.net/npm/skeleton-load/dist/skeleton-load.auto.js" defer></script>

<main data-skeleton="auto">
  <img src="/hero.jpg" alt="Hero">     <!-- automatic -->
  <section id="products"></section>    <!-- skeleton via auto -->
</main>
```

That's a complete integration. `auto` mirrors the real children of the container, so the placeholder matches the layout you already have. When the container is empty, it falls back to a calm list of rows.

### npm

```bash
npm install skeleton-load
```

```js
import { startSkeleton } from 'skeleton-load'

startSkeleton({ preset: 'shimmer', delay: 120 })
```

Or use a framework adapter:

```tsx
// React
import { Skeleton } from 'skeleton-load/react'

<Skeleton loading={pending} shape="card" ratio="4/3">
  <ProductCard product={product} />
</Skeleton>
```

---

## Demo

The repository ships with a five-page demo: overview + playground, shop, dashboard, editorial article and an SPA with client-side routing. The demo server deliberately delays its images so you can watch every skeleton do its job.

```bash
npm install
npm run build
npm run demo      # http://localhost:4173
```

The demo also includes a light/dark toggle, preset switcher, replay button and a live "loading" counter.

---

## How it behaves

| Situation | What happens |
| --- | --- |
| `<img>` / `<video>` / `<iframe>` | Placeholder until `load` or `error`. No attribute needed. |
| Media with `loading="lazy"` | Only painted when it comes within ~320 px of the viewport. |
| Empty container with `data-skeleton` | Painted immediately (after the delay). |
| Container that already has content | **Ignored by design.** Add `data-skeleton-state="loading"` to force it. |
| Container while content is loading | Use `data-skeleton-state="loading"`, then switch it to `"done"`. |
| `data-skeleton="off"` or `data-skeleton-skip` | The whole subtree is left alone. |
| Load finishes before `delay` | Nothing is painted — no flash. |
| Skeleton removed after a short paint | `minVisible` keeps it up long enough not to look like a glitch. |

> **The one rule worth remembering:** a skeleton container should be empty, or explicitly forced with `data-skeleton-state="loading"`. This is what keeps the library from covering real content.

---

## Element API

### Shapes

| `data-skeleton` | Result |
| --- | --- |
| `auto` | Mirrors the container's real children, or falls back to rows when empty. The best default. |
| `card` | Media block + title + two lines + footer. |
| `grid` | Grid of card cells. Pair with `data-skeleton-cols` and `data-skeleton-count`. |
| `list` | Rows with an avatar and two lines. Pair with `data-skeleton-count`. |
| `text` | Paragraph-like lines. Pair with `data-skeleton-lines`. |
| `table` | Header + rows with avatar, owner name, and three data cells. |
| `media` | A single media block with an aspect ratio. |
| `avatar` | A centred circle. |
| `chart` | A bar-chart silhouette. |
| `profile` | Avatar + two centred lines. |
| `off` | Opt the subtree out completely. |

An empty value (`data-skeleton`, `data-skeleton=""`, `data-skeleton="true"`) is treated as `auto`.

### Attributes

| Attribute | Used by | Description |
| --- | --- | --- |
| `data-skeleton="<shape>"` | any element | Shape to paint. |
| `data-skeleton-state="loading"` | any element | Force the skeleton on, even with content present. |
| `data-skeleton-state="done"` | any element | Reveal now and remove the skeleton. |
| `data-skeleton-preset="shimmer\|pulse\|static"` | any element | Override motion for this subtree. Inherited. |
| `data-skeleton-theme="light\|dark\|auto"` | any element | Override tone detection. Inherited. |
| `data-skeleton-lines="4"` | `text` | Number of lines (1–12). |
| `data-skeleton-count="6"` | `grid`, `list`, `table`, `auto` fallback | Repeated rows/cells (1–24). |
| `data-skeleton-cols="3"` | `grid` | Columns (1–6). |
| `data-skeleton-ratio="16/9"` | `card`, `grid`, `media` | Media aspect ratio. |
| `data-skeleton-h="250"` | any element | Reserve a minimum height in px while loading. |
| `data-skeleton-radius="12"` | any element | Placeholder corner radius in px. |
| `data-skeleton-depth="2"` | `auto` | Mirror two levels of children instead of one. |
| `data-skeleton-skip` | any element | Never skeleton this element or its subtree. |
| `data-skeleton-lazy="true"` | media | Treat the media as lazy even without `loading="lazy"`. |

### Driving it from your own state

The attribute you set is the attribute the engine observes. A boolean in your app maps to one attribute:

```html
<div id="panel" data-skeleton="card" data-skeleton-state="loading"></div>
```

```js
const panel = document.getElementById('panel')
panel.setAttribute('data-skeleton-state', data ? 'done' : 'loading')
```

No `refresh()` call is needed — the mutation is picked up automatically.

---

## JavaScript API

```js
import { startSkeleton, skeletonLoad } from 'skeleton-load'

startSkeleton({ preset: 'pulse', delay: 100 })

// Later, anywhere:
skeletonLoad.hide(element)
skeletonLoad.refresh(newSection)
skeletonLoad.setPreset('static')
```

For full control, create an isolated instance:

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

### Methods

| Method | Description |
| --- | --- |
| `start()` | Inject styles, start observing, scan the document. |
| `stop()` | Stop observing and remove every active skeleton. |
| `refresh(root?)` | Scan a subtree (or the configured root) again. |
| `update(options)` | Merge new options and refresh. |
| `setPreset(preset)` | Shortcut for `update({ preset })`. |
| `show(element)` / `hide(element)` | Drive one element manually. |
| `destroy()` | Stop and remove the injected stylesheet. |
| `active` | Elements currently showing a skeleton. |
| `report` | `{ shown, hidden, total }` counters. |

### Options

| Option | Default | Description |
| --- | --- | --- |
| `preset` | `"shimmer"` | `shimmer`, `pulse` or `static`. |
| `theme` | `"auto"` | `auto` derives the tone from the nearest opaque background; `light` / `dark` force it. |
| `delay` | `120` | Don't paint for loads faster than this (ms). Prevents flashing. |
| `minVisible` | `300` | Once painted, stay visible at least this long (ms). |
| `maxWait` | `5000` | Safety net: end the skeleton after this long. `0` disables. |
| `autoMedia` | `true` | Automatically skeleton `<img>`, `<video>` and `<iframe>`. |
| `observe` | `true` | Watch the DOM for late content and SPA navigation. |
| `css` | `true` | Inject the stylesheet. Set `false` if you import `skeleton-load/styles.css`. |
| `nonce` | `""` | CSP nonce for the injected `<style>` tag. |
| `root` | `document` | Subtree used for the initial scan. |
| `debug` | `false` | Outline every skeleton and expose what was matched. |
| `respectReducedMotion` | `true` | Honour `prefers-reduced-motion` and `prefers-reduced-data`. |
| `onShow` / `onHide` | — | Called when a skeleton appears or is removed. |

### Configuring the auto build

```html
<script>
  window.SKELETON_LOAD_CONFIG = { preset: 'pulse', delay: 150 }
</script>
<script src="/dist/skeleton-load.auto.js" defer></script>
```

Set `autoStart: false` to load the runtime without booting it. `window.SkeletonLoad` exposes `start`, `stop`, `refresh`, `setPreset`, `show`, `hide` and `engine`.

---

## Recipes

### Refresh a filtered list

```html
<div id="results" data-skeleton="grid" data-skeleton-cols="3" data-skeleton-count="6"></div>
```

```js
async function search(query) {
  const results = document.getElementById('results')
  results.innerHTML = ''                 // empty the zone
  results.setAttribute('data-skeleton-state', 'loading')
  const data = await fetch(`/api/search?q=${query}`).then((r) => r.json())
  results.innerHTML = data.map(card).join('')
  results.setAttribute('data-skeleton-state', 'done')
}
```

### SPA route change

```js
function render(view) {
  const outlet = document.getElementById('outlet')
  outlet.innerHTML = ''
  outlet.setAttribute('data-skeleton', 'auto')
  outlet.setAttribute('data-skeleton-state', 'loading')
  loadView(view).then((html) => {
    outlet.innerHTML = html
    outlet.setAttribute('data-skeleton-state', 'done')
  })
}
```

The engine's `MutationObserver` also catches new content that appears without any call at all.

### Server-rendered loading state

Render the attribute in your HTML so the first paint already has a skeleton:

```html
<div data-skeleton="table" data-skeleton-state="loading" data-skeleton-count="6"></div>
```

Then flip it to `done` on hydration or when the data resolves. No client-only flash.

### One stubborn image

```html
<img src="/chart.png" data-skeleton="media" data-skeleton-ratio="16/9">
```

### Turn everything off for a section

```html
<section data-skeleton-skip>...</section>
```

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
| `loading` | `boolean` | Show the skeleton while `true`. |
| `shape` | `Shape` | Defaults to `auto`. |
| `preset` | `Preset` | Per-element motion. |
| `lines` / `ratio` / `height` | `number` / `string` / `number` | Same as the data attributes. |
| `as` | `ElementType` | Rendered element. Defaults to `div`. |

`useSkeleton(loading, options)` returns the raw attributes when a wrapper isn't wanted:

```tsx
import { useSkeleton } from 'skeleton-load/react'

function Panel({ loading, children }) {
  const attrs = useSkeleton(loading, { shape: 'list', lines: 4 })
  return <section {...attrs}>{children}</section>
}
```

`startSkeleton()` boots the engine without rendering anything.

## Next.js

The React adapter is all you need; the engine boots on mount and injects its stylesheet:

```tsx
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

For static exports you can also wrap the config:

```js
// next.config.mjs
import { withSkeleton } from 'skeleton-load/next'

export default withSkeleton({}, { preset: 'shimmer', delay: 120 })
```

> `withSkeleton` injects the runtime into HTML emitted through webpack. On the App Router, prefer the component above — it works with streaming and doesn't depend on the HTML build step.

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

For Nuxt, register a client-only plugin (`plugins/skeleton.client.ts`) so the engine never runs during SSR.

## Vite

```ts
// vite.config.ts
import { defineConfig } from 'vite'
import { skeletonLoad } from 'skeleton-load/vite'

export default defineConfig({
  plugins: [skeletonLoad({ preset: 'shimmer', autoMark: true })],
})
```

Injects the critical CSS, inlines the runtime and adds the config object to `index.html`.

Options: `preset`, `theme`, `delay`, `minVisible`, `maxWait`, `autoMedia`, `observe`, `debug`, `runtime` (`"inline" | "external" | "none"`), `src`, `css`, `nonce`, `autoMark`.

With `runtime: 'external'`, copy `dist/skeleton-load.auto.js` to the URL in `src` yourself.

## Webpack

```js
// webpack.config.js
const { SkeletonLoadPlugin } = require('skeleton-load/webpack')

module.exports = {
  plugins: [new SkeletonLoadPlugin({ preset: 'shimmer', autoMark: true })],
}
```

Hooks `processAssets` and injects into every emitted `.html` asset. Idempotent.

---

## Styling

Import the stylesheet once if runtime injection is disabled:

```js
import 'skeleton-load/styles.css'
```

### Presets

| Preset | Look |
| --- | --- |
| `shimmer` | A highlight sweeps across every block. Default. |
| `pulse` | Blocks fade in and out together. |
| `static` | No animation; a calm grey block. |

### Tokens

Every visual is a CSS variable on `.skl-overlay`:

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
  --skl-speed: 1.6s;
}
```

Scope an override to one region:

```css
.dark-panel .skl-overlay {
  --skl-base: rgba(255, 255, 255, 0.12);
  --skl-highlight: rgba(255, 255, 255, 0.24);
}
```

### Light and dark

The engine finds the nearest opaque background behind an element and sets `data-skl-tone="light|dark"`, so skeletons stay visible on dark themes with no configuration. Force it per element with `data-skeleton-theme="dark"` or globally with the `theme` option.

You can target the result directly:

```css
.skl-overlay[data-skl-tone="dark"] {
  --skl-base: rgba(255, 255, 255, 0.14);
}
```

---

## Accessibility

- Overlays are `aria-hidden` and `pointer-events: none`.
- Content is hidden with `visibility`, which also removes it from the accessibility tree while it isn't usable yet.
- `prefers-reduced-motion: reduce` disables the shimmer and the reveal animation.
- `prefers-reduced-data: reduce` drops the shimmer gradient.
- Animations pause while the tab is hidden.
- `forced-colors` mode falls back to `CanvasText`.
- Nothing runs until the DOM is ready.

## How it avoids layout shift

1. Media keeps its intrinsic box; the overlay is positioned over the media and never affects layout.
2. Empty containers are measured invisibly at their real width, then the measured height is reserved as `min-height` on the host.
3. Content is hidden with `visibility`, not `display`, so the layout is already correct while the skeleton plays.
4. `delay` prevents a skeleton from flashing on warm caches; `minVisible` prevents a sub-frame appearance.

Measured in the bundled demo: shop `CLS ≈ 0.019`, dashboard `CLS ≈ 0.011`, SPA `0` — all well under the "good" threshold of 0.1.

## Browser support

Chrome/Edge 88+, Firefox 89+, Safari 15+. The library relies on CSS variables, `aspect-ratio`, `ResizeObserver` and `IntersectionObserver`. Older browsers still get placeholders and timing; some of the richer shapes render in a simplified form.

---

## CLI

```bash
npx skeleton-load init
npx skeleton-load record http://localhost:3000
npx skeleton-load inject --dir dist
```

| Command | What it does |
| --- | --- |
| `init` | Detects Next, Vite, Nuxt, React or plain HTML and prints the exact setup. |
| `record [url] [--port 7317]` | Starts a dev server; paste one line into DevTools, then click any element to copy its snippet. Works on any site, including production. |
| `inject [--dir dist]` | Adds the runtime and CSS to every built `.html` file. Idempotent. |

---

## What it deliberately doesn't do

- **No automatic detection for cards, text or tables.** Guessing produces mismatched shapes; one attribute is a better contract.
- **No skeletons for containers that already have content.** Empty the zone or set `data-skeleton-state="loading"`.
- **No CSS background-image tracking.** Use `<img>` when you need a skeleton.
- **No Shadow DOM scanning.** Call `engine.refresh(shadowRoot)` and pass attributes manually if you need it.
- **No data fetching.** The engine only renders the loading state; how the data arrives is your call.

---

## Project layout

```
src/core/        engine, config, shapes, tokens, singleton
src/react/       React component + hook
src/vue/         Vue component + plugin
src/next/        next.config wrapper
src/plugins/     Vite and Webpack injection
src/cli/         init / inject / record
src/styles/      skeleton stylesheet (shipped as a generated string)
demo/            five-page demo + latency server
tests/           engine tests (jsdom)
scripts/         prebuild, postbuild, size report
```

## Development

```bash
npm install
npm run build       # prebuild → tsup → postbuild (IIFE + CLI + CSS)
npm test            # 18 engine tests in jsdom
npm run typecheck
npm run size
npm run demo
```

Build order matters: `scripts/prebuild.mjs` generates `src/core/css.generated.ts` and `src/plugins/runtime.generated.ts` before `tsup` compiles, and `scripts/postbuild.mjs` writes the IIFE bundles after `tsup` cleans `dist`.

## Publishing

```bash
npm login
npm publish
```

`prepublishOnly` runs the build and the full test suite first.

## License

MIT © youss
