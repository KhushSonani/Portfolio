import { token } from '../fx/types'

let fonts: Promise<string> | undefined
// SVG image documents cannot load external font files. Embed the site fonts once.
async function inlineFonts() {
  const rules = Array.from(document.styleSheets).flatMap((sheet) => {
    try {
      return Array.from(sheet.cssRules).filter(
        (r): r is CSSFontFaceRule => r instanceof CSSFontFaceRule,
      )
    } catch {
      return []
    }
  })
  return (
    await Promise.all(
      rules.map(async (rule) => {
        const file = rule.style
          .getPropertyValue('src')
          .match(/url\(["']?([^"')]+\.woff2)["']?\)/)?.[1]
        if (!file) return ''
        const url = new URL(file, rule.parentStyleSheet?.href || location.href)
        if (url.origin !== location.origin) return ''
        const response = await fetch(url)
        const bytes = new Uint8Array(await response.arrayBuffer())
        return (
          '@font-face{font-family:' +
          rule.style.getPropertyValue('font-family') +
          ';font-weight:' +
          rule.style.getPropertyValue('font-weight') +
          ';src:url(data:font/woff2;base64,' +
          btoa(String.fromCharCode(...bytes)) +
          ') format("woff2")}'
        )
      }),
    )
  ).join('\n')
}
// Only rasterise visible stages. The contact orbit and controls stay live above the fold.
export async function capture(area: HTMLElement, scale: number) {
  const box = area.getBoundingClientRect()
  const w = Math.round(box.width),
    h = Math.round(box.height)
  const surface = document.createElement('canvas')
  surface.width = Math.round(w * scale)
  surface.height = Math.round(h * scale)
  const ctx = surface.getContext('2d')!
  ctx.scale(surface.width / w, surface.height / h)
  ctx.fillStyle = token('bg')
  ctx.fillRect(0, 0, w, h)
  const root = document.createElement('div')
  root.dataset.theme = document.documentElement.dataset.theme || 'sanctum'
  root.style.cssText = 'position:relative;overflow:hidden;width:' + w + 'px;height:' + h + 'px'
  const style = document.createElement('style')
  const sheets = Array.from(document.styleSheets).flatMap((sheet) => {
    try {
      return Array.from(sheet.cssRules)
        .filter((r) => !(r instanceof CSSFontFaceRule))
        .map((r) => r.cssText)
    } catch {
      return []
    }
  })
  fonts ??= inlineFonts().catch(() => '')
  style.textContent =
    (await fonts) +
    sheets.join('\n').replace(/url\([^)]*\)/g, 'none') +
    '\n*,*::after,*::before{animation:none!important;transition:none!important}'
  root.append(style)
  for (const source of [area]) {
    const b = source.getBoundingClientRect()
    if (b.bottom <= box.top || b.top >= box.top + h) continue
    const clone = source.cloneNode(true) as HTMLElement
    Object.assign(clone.style, {
      position: 'absolute',
      inset: 'auto',
      margin: '0',
      left: b.left - box.left + 'px',
      top: b.top - box.top + 'px',
      width: b.width + 'px',
      height: b.height + 'px',
    })
    root.append(clone)
    // Preserve the live pixels of each image and stage canvas, including the smoke.
    const originals = source.querySelectorAll<HTMLImageElement | HTMLCanvasElement>('img,canvas')
    clone
      .querySelectorAll<HTMLImageElement | HTMLCanvasElement>('img,canvas')
      .forEach((node, i) => {
        if (node.closest('[data-fold-ignore]')) return
        const from = originals[i]
        const copy = document.createElement('canvas')
        copy.width = Math.max(1, Math.round(from.clientWidth * scale))
        copy.height = Math.max(1, Math.round(from.clientHeight * scale))
        const img = node instanceof HTMLImageElement ? node : document.createElement('img')
        if (img !== node) {
          img.className = node.className
          node.replaceWith(img)
        }
        img.removeAttribute('srcset')
        try {
          copy.getContext('2d')!.drawImage(from, 0, 0, copy.width, copy.height)
          img.src = copy.toDataURL()
        } catch {
          img.remove()
        }
      })
    clone.querySelectorAll('source,[data-fold-ignore]').forEach((n) => n.remove())
  }
  const xml = new XMLSerializer().serializeToString(root)
  const image = new Image()
  image.src =
    'data:image/svg+xml;charset=utf-8,' +
    encodeURIComponent(
      '<svg xmlns="http://www.w3.org/2000/svg" width="' +
        w +
        '" height="' +
        h +
        '"><foreignObject width="100%" height="100%">' +
        xml +
        '</foreignObject></svg>',
    )
  await image.decode()
  ctx.drawImage(image, 0, 0, w, h)
  return surface
}
