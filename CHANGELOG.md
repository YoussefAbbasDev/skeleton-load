# Changelog

All notable changes to this project are documented here. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and the project adheres to [Semantic Versioning](https://semver.org/).

## [0.1.0] — 2026-12-02

First public release.

### Added

- Automatic skeletons for `<img>`, `<video>` and `<iframe>`, including lazy media.
- One-attribute container API (`data-skeleton`) with shapes: `auto`, `card`, `grid`, `list`, `text`, `table`, `media`, `avatar`, `chart`, `profile`, `off`.
- Presets `shimmer`, `pulse` and `static`, overridable per subtree.
- Automatic light/dark tone detection from the nearest opaque surface, plus `data-skeleton-theme` overrides.
- Layout reservation: media keeps its intrinsic box and empty containers reserve their measured skeleton height, keeping demo CLS well under 0.1.
- `delay`, `minVisible` and `maxWait` timing controls.
- DOM observation for SPA navigation, late content, `data-skeleton-state` changes, theme changes and shape attribute updates.
- React adapter: `Skeleton`, `SkeletonGroup`, `useSkeleton`, `startSkeleton`.
- Vue adapter: `Skeleton`, `SkeletonGroup`, `SkeletonLoad` plugin.
- Next.js config wrapper: `withSkeleton`.
- Vite plugin and Webpack plugin with inline/external runtime modes.
- CLI: `init`, `inject`, `record`.
- Dev-only element recorder for copying skeleton snippets from any page.
- CDN build (`skeleton-load/dist/skeleton-load.auto.js`) and `styles.css` export.
- Accessibility support: reduced motion, reduced data, forced colors, hidden overlays, paused background animations.
- Five-page demo (shop, dashboard, article, SPA, playground) with artificial latency.

### Packaging

- ESM + CJS builds with per-condition type declarations.
- Zero runtime dependencies.
- Typescript types for every public entry.
