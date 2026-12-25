import { mixAt } from '../theme/convert'
import { paintEnergy } from '../theme/paintEnergy'
import { useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import { useEngine } from './store'
import { quality } from './quality'

const trail = { segments: 30, life: 800, idle: 2000, touch: 260, opacity: 0.66 }
type Sample = { x: number; y: number; time: number; seed: number }

export function CursorTrail() {
  const ref = useRef<HTMLCanvasElement>(null)
  const reduced = useEngine(s => s.reducedMotion)
  const lite = quality(s => s.lite)
  useEffect(() => {
    const canvas = ref.current
    const ctx = canvas?.getContext('2d')
    if (!canvas || !ctx || reduced) return
    const style = getComputedStyle(document.documentElement)
    const [hot, cold, light] = ['--orange', '--crimson', '--light']
      .map(key => style.getPropertyValue(key).trim())
    const points: Sample[] = []
    let frame = 0, last = 0, touch = false
    const events = new AbortController()
    const opts = { passive: true, signal: events.signal }
    const clear = () => {
      cancelAnimationFrame(frame)
      frame = 0
      points.length = 0
      ctx.clearRect(0, 0, canvas.width, canvas.height)
    }
    const resize = () => {
      clear()
      const ratio = Math.min(2, devicePixelRatio)
      canvas.width = Math.round(canvas.clientWidth * ratio)
      canvas.height = Math.round(canvas.clientHeight * ratio)
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0)
      ctx.globalCompositeOperation = 'lighter'
      ctx.lineCap = 'round'
    }
    const glow = (x: number, y: number, r: number, color: string, alpha: number) => {
      const g = ctx.createRadialGradient(x, y, 0, x, y, r)
      g.addColorStop(0, color === light ? light :
        'color-mix(in oklab,' + color + ',' + style.getPropertyValue('--green-energy') + ' ' + mixAt(x, y) * 100 + '% )')
      g.addColorStop(1, 'transparent')
      ctx.globalAlpha = alpha
      ctx.fillStyle = g
      ctx.fillRect(x - r, y - r, 2 * r, 2 * r)
    }
    const draw = (now: number) => {
      frame = 0
      ctx.clearRect(0, 0, canvas.width, canvas.height)
      if (!points.length || document.hidden) return
      const orange = paintEnergy(ctx, hot), crimson = paintEnergy(ctx, cold)
      const age = now - last
      const life = touch ? trail.touch : trail.life
      const fade = Math.min(1, 1 - (age - (touch ? 0 : trail.idle)) / life)
      if (fade <= 0) return clear()
      const head = points[points.length - 1]
      const size = touch ? 0.54 : 1
      for (let i = 0; i < points.length; i++) {
        const p = points[i]
        const t = Math.max(0, (now - p.time) / life)
        if (t >= 1) continue
        const weight = (1 - t) * (i + 1) / points.length
        const color = weight > 0.58 ? hot : cold
        if (i && p.time - points[i - 1].time < 100) {
          const prev = points[i - 1]
          ctx.strokeStyle = weight > 0.58 ? orange : crimson
          ctx.beginPath()
          ctx.moveTo(prev.x, prev.y)
          ctx.lineTo(p.x, p.y)
          ctx.lineWidth = 17 * weight * size
          ctx.globalAlpha = 0.23 * weight
          ctx.stroke()
          ctx.lineWidth = 5 * weight * size
          ctx.globalAlpha = 0.96 * weight
          ctx.stroke()
        }
        if (!lite || i % 3 === 0) {
          const drift = Math.sin(p.seed + t * 6) * t * 28
          glow(p.x + drift, p.y - 42 * t * size, (20 + t * 23) * size, color, 0.21 * (1 - t))
        }
        if (i % 5 === 0) glow(p.x + Math.cos(p.seed) * t * 38, p.y - t * 59, 3, hot, 1 - t)
      }
      glow(head.x, head.y, 38 * size, cold, fade * 0.55)
      glow(head.x, head.y, 18 * size, hot, fade)
      glow(head.x, head.y, 5 * size, light, fade)
      frame = requestAnimationFrame(draw)
    }
    const move = (x: number, y: number, finger: boolean) => {
      if (document.hidden) return
      if (touch !== finger) clear()
      touch = finger
      last = performance.now()
      points.push({ x, y, time: last, seed: Math.random() * 6.28 })
      if (points.length > trail.segments + 1) points.shift()
      if (!frame) frame = requestAnimationFrame(draw)
    }
    resize()
    window.addEventListener('pointermove', e => {
      if (e.pointerType !== 'touch') move(e.clientX, e.clientY, false)
    }, opts)
    window.addEventListener('touchmove', e => {
      if (e.touches.length === 1) move(e.touches[0].clientX, e.touches[0].clientY, true)
    }, opts)
    window.addEventListener('resize', resize, opts)
    document.addEventListener('visibilitychange', clear, opts)
    return () => {
      clear()
      events.abort()
    }
  }, [reduced, lite])
  return reduced ? null : createPortal(
    <canvas ref={ref} className="cursorTrail" style={{opacity: trail.opacity}} aria-hidden="true" />,
    document.body,
  )
}
