import { useEngine, type Point } from '../engine/store'
import { clockSweep, cue } from '../engine/audio'
import { locket } from '../data/locket'

export const wave = { x: 0, y: 0, radius: 0, feather: 0, mix: 0, active: false }
const clamp = (t: number) => Math.max(0, Math.min(1, t))
const smooth = (t: number) => t * t * (3 - 2 * t)
export function mixAt(x: number, y: number) {
  if (!wave.feather) return wave.mix
  return smooth(clamp((wave.radius - Math.hypot(x - wave.x, y - wave.y)) / wave.feather))
}

function front(point: Point) {
  const canvas = document.createElement('canvas')
  canvas.className = 'theme-front'
  canvas.setAttribute('aria-hidden', 'true')
  const ratio = Math.min(devicePixelRatio, 2)
  canvas.width = innerWidth * ratio
  canvas.height = innerHeight * ratio
  canvas.style.width = innerWidth + 'px'
  canvas.style.height = innerHeight + 'px'
  document.body.append(canvas)
  const ctx = canvas.getContext('2d')!
  const palette = getComputedStyle(document.documentElement)
  ctx.scale(ratio, ratio)
  ctx.translate(point.x, point.y)
  ctx.strokeStyle = palette.getPropertyValue('--light').trim()
  ctx.shadowColor = ctx.fillStyle = palette.getPropertyValue('--green-energy').trim()
  ctx.shadowBlur = 9
  ctx.font = '14px serif'
  ctx.textAlign = 'center'
  return {
    remove: () => canvas.remove(),
    paint(radius: number) {
      ctx.clearRect(-point.x, -point.y, canvas.width, canvas.height)
      ctx.globalAlpha = clamp(radius / 60)
      ctx.beginPath()
      ctx.arc(0, 0, radius, 0, 2 * Math.PI)
      ctx.stroke()
      ctx.save()
      const count = 96
      for (let i = 0; i < count; i++) {
        ctx.rotate(2 * Math.PI / count)
        ctx.fillRect(0, -radius, 1, i % 4 ? 4 : 9)
        if (i % 4 === 0 && radius > 74) ctx.fillText('ᚱᚹᚲᛟᚷᚨ'[(i / 4) % 6], 0, 24 - radius)
      }
      ctx.restore()
    },
  }
}

// Measure layout only when it changes. Photo nodes stay untouched.
function targets() {
  const selector = 'main, [data-stage], .sound, a, button, h1, h2, h3, h1 span, p, li, [data-id], [data-name], [data-figure], [data-vision], [data-wave], article, nav, label'
  return Array.from(document.querySelectorAll<HTMLElement>(selector)).flatMap(el => {
    const rect = el.getBoundingClientRect()
    if (!rect.width || rect.bottom < 0 || rect.top > innerHeight) return []
    return [{ el, x: clamp((rect.left + rect.width / 2) / innerWidth) * innerWidth, y: clamp((rect.top + rect.height / 2) / innerHeight) * innerHeight }]
  })
}

export async function convert(point: Point, source: 'lab' | 'stone' = 'lab') {
  if (wave.active) return
  const root = document.documentElement
  const { theme, reducedMotion } = useEngine.getState()
  const forward = theme === 'sanctum'
  const next = forward ? 'green' : 'sanctum'
  const duration = reducedMotion ? locket.reducedMs : locket.totalMs
  const far = Math.hypot(Math.max(point.x, innerWidth - point.x), Math.max(point.y, innerHeight - point.y))
  const limit = far * locket.exitRadius
  // Cap the feather so even the far corner completes before the front exits.
  const feather = reducedMotion ? 0 : Math.min(limit - far, Math.hypot(innerWidth, innerHeight) * locket.feather)
  const ring = reducedMotion ? null : front(point)
  const finish = source === 'stone' && !reducedMotion ? clockSweep(duration) : undefined
  cue('theme-convert-sweep')
  Object.assign(wave, point, { active: true, feather })
  let nodes = targets()
  const touched = new Set<HTMLElement>()
  const events = new AbortController()
  let dirty = false
  for (const type of ['resize', 'scroll']) window.addEventListener(type, () => { dirty = true }, { signal: events.signal, passive: true })
  const start = performance.now()
  await new Promise<void>(resolve => {
    let frame = 0
    function paint() {
      cancelAnimationFrame(frame)
      const t = clamp((performance.now() - start) / duration)
      wave.mix = smooth(forward ? t : 1 - t)
      wave.radius = limit * wave.mix
      if (dirty) {
        nodes = targets()
        dirty = false
      }
      root.style.setProperty('--mix', String(wave.mix))
      for (const el of touched) {
        if (t === 1) el.style.setProperty('--mix', String(wave.mix))
      }
      for (const { el, x, y } of nodes) {
        if (!touched.has(el)) {
          el.dataset.waveNode = ''
          touched.add(el)
        }
        el.style.setProperty('--mix', String(mixAt(x, y)))
      }
      ring?.paint(wave.radius)
      window.dispatchEvent(new Event('themeframe'))
      if (t === 1) resolve()
      else frame = requestAnimationFrame(paint)
    }
    document.addEventListener('visibilitychange', paint, { signal: events.signal })
    paint()
  })
  events.abort()
  ring?.remove()
  finish?.()
  wave.feather = 0
  wave.active = false
  for (const el of touched) {
    el.style.removeProperty('--mix')
    delete el.dataset.waveNode
  }
  root.dataset.theme = next
  useEngine.setState({ theme: next })
}
