/**
 * skeleton-load recorder — a dev-only overlay.
 * Load it on a running page, click the elements you want skeletons for,
 * and the right data-attributes land in your clipboard.
 */
interface Shape {
  id: string
  label: string
}

const SHAPES: Shape[] = [
  { id: 'auto', label: 'Auto' },
  { id: 'card', label: 'Card' },
  { id: 'grid', label: 'Grid' },
  { id: 'list', label: 'List' },
  { id: 'text', label: 'Text' },
  { id: 'table', label: 'Table' },
  { id: 'media', label: 'Media' },
  { id: 'avatar', label: 'Avatar' },
  { id: 'chart', label: 'Chart' },
  { id: 'profile', label: 'Profile' },
]

const CSS = `
.sklr-panel{position:fixed;right:16px;bottom:16px;z-index:2147483647;width:264px;padding:12px;border-radius:14px;
background:#111318;color:#f4f4f6;font:12px/1.4 ui-sans-serif,system-ui,-apple-system,Segoe UI,Roboto,sans-serif;
box-shadow:0 18px 50px rgba(0,0,0,.45);border:1px solid rgba(255,255,255,.12)}
.sklr-title{display:flex;align-items:center;justify-content:space-between;font-weight:650;font-size:12px;letter-spacing:.02em;margin-bottom:8px}
.sklr-badge{font-size:10px;padding:2px 6px;border-radius:999px;background:rgba(255,255,255,.1);color:#c9ccd6}
.sklr-grid{display:grid;grid-template-columns:1fr 1fr;gap:6px;margin-bottom:10px}
.sklr-btn{cursor:pointer;border:1px solid rgba(255,255,255,.14);background:rgba(255,255,255,.04);color:#e7e9ee;
font:inherit;padding:6px 8px;border-radius:8px;text-align:left;transition:background .15s,border-color .15s}
.sklr-btn:hover{background:rgba(255,255,255,.1)}
.sklr-btn[data-active="1"]{background:#fff;color:#111318;border-color:#fff;font-weight:650}
.sklr-hint{color:#9aa0ad;font-size:11px;line-height:1.5}
.sklr-hint b{color:#f4f4f6;font-weight:600}
.sklr-close{cursor:pointer;background:none;border:0;color:#9aa0ad;font-size:14px;padding:0 2px}
.sklr-outline{position:fixed;z-index:2147483646;pointer-events:none;border:2px solid #ff2d78;border-radius:6px;
background:rgba(255,45,120,.08);transition:all .06s linear}
.sklr-toast{position:fixed;left:50%;bottom:24px;transform:translateX(-50%);z-index:2147483647;background:#111318;color:#fff;
padding:10px 14px;border-radius:10px;font:12px ui-sans-serif,system-ui,sans-serif;box-shadow:0 12px 30px rgba(0,0,0,.4);
border:1px solid rgba(255,255,255,.14);opacity:0;transition:opacity .2s}
.sklr-toast[data-show="1"]{opacity:1}
`

function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className?: string,
  text?: string,
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag)
  if (className) node.className = className
  if (text) node.textContent = text
  return node
}

function copy(text: string): Promise<void> {
  if (navigator.clipboard?.writeText) return navigator.clipboard.writeText(text)
  const area = document.createElement('textarea')
  area.value = text
  area.style.position = 'fixed'
  area.style.opacity = '0'
  document.body.appendChild(area)
  area.select()
  try {
    document.execCommand('copy')
  } catch {
    /* ignore */
  }
  area.remove()
  return Promise.resolve()
}

export function mountRecorder(): () => void {
  if (document.querySelector('.sklr-panel')) return () => {}
  const style = el('style')
  style.textContent = CSS
  document.head.appendChild(style)

  const outline = el('div', 'sklr-outline')
  outline.style.display = 'none'
  const toast = el('div', 'sklr-toast')

  let shape = 'auto'
  let hovered: Element | null = null

  const panel = el('div', 'sklr-panel')
  const title = el('div', 'sklr-title')
  title.appendChild(el('span', '', 'skeleton-load recorder'))
  const badge = el('span', 'sklr-badge', 'dev')
  const close = el('button', 'sklr-close', '✕')
  close.type = 'button'
  const titleRight = el('span', '')
  titleRight.style.display = 'flex'
  titleRight.style.gap = '8px'
  titleRight.style.alignItems = 'center'
  titleRight.append(badge, close)
  title.appendChild(titleRight)

  const grid = el('div', 'sklr-grid')
  const buttons = new Map<string, HTMLButtonElement>()
  for (const item of SHAPES) {
    const button = el('button', 'sklr-btn', item.label)
    button.type = 'button'
    button.dataset.active = item.id === shape ? '1' : '0'
    button.addEventListener('click', () => {
      shape = item.id
      for (const [id, node] of buttons) node.dataset.active = id === shape ? '1' : '0'
    })
    buttons.set(item.id, button)
    grid.appendChild(button)
  }

  const hint = el('div', 'sklr-hint')
  hint.innerHTML =
    'Hover an element and <b>click</b> it to copy the snippet.<br><b>Esc</b> closes the recorder.'

  panel.append(title, grid, hint)
  document.body.append(panel, outline, toast)

  const snippetFor = (target: Element): string => {
    const tag = target.tagName.toLowerCase()
    const attributes: string[] = []
    const className = target.getAttribute('class')
    if (className) attributes.push(`class="${className}"`)
    attributes.push(`data-skeleton="${shape}"`)
    const rect = target.getBoundingClientRect()
    const empty = target.childElementCount === 0
    if (empty && rect.height > 24) attributes.push(`data-skeleton-h="${Math.round(rect.height)}"`)
    if (shape === 'grid') {
      const columns = getComputedStyle(target).gridTemplateColumns?.split(' ').filter(Boolean).length ?? 3
      if (columns > 0) attributes.push(`data-skeleton-cols="${columns}"`)
    }
    return `<${tag} ${attributes.join(' ')}></${tag}>`
  }

  const showToast = (message: string): void => {
    toast.textContent = message
    toast.dataset.show = '1'
    setTimeout(() => {
      toast.dataset.show = '0'
    }, 1800)
  }

  const onMove = (event: MouseEvent): void => {
    const target = event.target as Element | null
    if (!target || target.closest('.sklr-panel') || target === hovered) return
    hovered = target
    const rect = target.getBoundingClientRect()
    outline.style.display = 'block'
    outline.style.left = `${rect.left}px`
    outline.style.top = `${rect.top}px`
    outline.style.width = `${rect.width}px`
    outline.style.height = `${rect.height}px`
  }

  const onClick = (event: MouseEvent): void => {
    const target = event.target as Element | null
    if (!target || target.closest('.sklr-panel') || target === document.documentElement) return
    event.preventDefault()
    event.stopPropagation()
    const snippet = snippetFor(target)
    void copy(snippet).then(() => showToast(`Copied: ${snippet.slice(0, 64)}${snippet.length > 64 ? '…' : ''}`))
    console.info('[skeleton-load] copied:', snippet)
  }

  const onKey = (event: KeyboardEvent): void => {
    if (event.key === 'Escape') destroy()
  }

  const destroy = (): void => {
    panel.remove()
    outline.remove()
    toast.remove()
    style.remove()
    document.removeEventListener('mousemove', onMove, true)
    document.removeEventListener('click', onClick, true)
    document.removeEventListener('keydown', onKey, true)
  }

  close.addEventListener('click', destroy)
  document.addEventListener('mousemove', onMove, true)
  document.addEventListener('click', onClick, true)
  document.addEventListener('keydown', onKey, true)

  console.info('[skeleton-load] recorder ready — click any element to copy its snippet.')
  return destroy
}

if (typeof window !== 'undefined') {
  const boot = (): void => {
    mountRecorder()
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot, { once: true })
  else boot()
}
