import css from './css.generated'

const STYLE_ID = 'skeleton-load-styles'

/** Injects the runtime stylesheet once per document. */
export function injectStyles(nonce?: string): HTMLStyleElement | null {
  if (typeof document === 'undefined') return null
  const existing = document.getElementById(STYLE_ID) as HTMLStyleElement | null
  if (existing) return existing
  const style = document.createElement('style')
  style.id = STYLE_ID
  style.setAttribute('data-skeleton-load', '')
  if (nonce) style.setAttribute('nonce', nonce)
  style.textContent = css
  const head = document.head ?? document.documentElement
  head.prepend(style)
  return style
}

export function removeStyles(): void {
  document.getElementById(STYLE_ID)?.remove()
}

export { css as cssText }
