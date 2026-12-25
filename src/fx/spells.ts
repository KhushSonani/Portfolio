import * as T from 'three'
import { clamp, tau, token } from './types'
import type { Particles } from './particles'

function runeLayer(layer: number) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 1024
  const ctx = canvas.getContext('2d')!
  ctx.translate(512, 512)
  ctx.strokeStyle = token('light')
  ctx.lineWidth = 3
  const radius = 466 - layer * 119
  for (const r of [radius, radius - 9, radius - 67]) {
    ctx.beginPath()
    ctx.arc(0, 0, r, 0, tau)
    ctx.stroke()
  }
  const n = 48 - layer * 12
  for (let i = 0; i < n; i++) {
    ctx.rotate(tau / n)
    ctx.save()
    ctx.translate(0, 35 - radius)
    ctx.beginPath()
    ctx.moveTo(-10, 17)
    ctx.lineTo(-10, -17)
    ctx.lineTo(12, i % 2 ? 0 : 17)
    ctx.lineTo(12, -17)
    ctx.moveTo(-16, i % 3 ? 0 : 10)
    ctx.lineTo(16, i % 4 ? 0 : -10)
    ctx.stroke()
    ctx.restore()
  }
  ctx.beginPath()
  for (let j = 0; j <= 8; j++) {
    const a = (j * tau * 3) / 8
    ctx.lineTo((radius - 68) * Math.cos(a), (radius - 68) * Math.sin(a))
  }
  ctx.stroke()
  const map = new T.CanvasTexture(canvas)
  return new T.Mesh(
    new T.PlaneGeometry(1.87, 1.87),
    new T.MeshBasicMaterial({
      map,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
    }),
  )
}

export class Sigils extends T.Group {
  circles = [0, 1, 2].map(runeLayer)
  constructor() {
    super()
    this.add(...this.circles)
  }
  attachAt(point: T.Vector2, time: number, color: T.Color) {
    this.position.set(point.x, point.y, 0)
    this.circles.forEach((layer, i) => {
      layer.rotation.z = time * [0.18, -0.31, 0.48][i]
      layer.material.color.copy(color)
    })
  }
  dispose() {
    for (const l of this.circles) {
      l.geometry.dispose()
      l.material.map?.dispose()
      l.material.dispose()
    }
  }
}

export function portal(p: Particles, time: number, color: T.Color, hot: T.Color, lite: boolean) {
  const radius = 0.58 * (1 - (1 - clamp(time / 1.05)) ** 3)
  const count = lite ? 760 : 2250
  for (let i = 0; i < count; i++) {
    const seed = (i * 0.754877666) % 1
    const age = (time * (0.85 + seed) + i * 0.41421356) % 1
    const a = i * 2.39996 - time * 1.6 + age * 0.6
    const c = Math.cos(a),
      s = Math.sin(a)
    const travel = age ** 2.5 * (0.12 + 0.46 * seed)
    const r = radius + 0.012 * Math.sin(i * 36 + time * 6) + travel * 0.36
    const x = c * r + s * travel,
      y = s * r - c * travel - 0.26 * age ** 4
    const length = 0.009 + age * 0.071 * seed
    p.line(
      x,
      y,
      x + s * length,
      y - (c + age * 0.6) * length,
      lite ? 0.019 : 0.012,
      i % 6 ? color : hot,
      1 - age * 0.65,
    )
    if (i % 6 === 0) p.add(x, y, 0.14, 0.14, color, 0.2 * (1 - age))
  }
  return radius
}

export class Trail {
  points: { x: number; y: number; t: number }[] = []
  push(x: number, y: number, t: number) {
    this.points.push({ x, y, t })
    if (this.points.length > 96) this.points.shift()
  }
  draw(p: Particles, t: number, colors: T.Color[], mobile: boolean) {
    const lifetime = mobile ? 0.28 : 0.56
    while (this.points.length && this.points[0].t < t - lifetime) this.points.shift()
    this.points.forEach(({ x, y, t: birth }, i) => {
      const age = (t - birth) / lifetime
      const prev = this.points[i - 1]
      for (let j = 0; j < 4; j++) {
        const dx = Math.sin(y * 13 + t * 5 + j) * age * 0.09,
          dy = Math.cos(x * 11 - t * 6 + j) * age * 0.09
        const tint = colors[j % colors.length]
        p.add(x + dx, y + dy, 0.15, 0.15, tint, 0.16 * (1 - age))
        if (prev && birth - prev.t < 0.09)
          p.line(x + dx, y + dy, prev.x + dx, prev.y + dy, 0.022, tint, 0.48 * (1 - age))
      }
    })
  }
}

export function bolt(
  p: Particles,
  mist: Particles,
  t: number,
  target: T.Vector2,
  color: T.Color,
  hot: T.Color,
  still: boolean,
) {
  const hit = clamp((t - 0.5) / 0.72)
  const u = clamp(t * 2)
  for (let i = 0; i < 95; i++) {
    const f = Math.max(0, u - i * 0.004)
    const x = -0.76 + (target.x + 0.76) * f,
      y = -0.34 + (target.y + 0.34) * f + 0.25 * Math.sin(f * Math.PI)
    const str = (1 - i / 95) * (1 - hit)
    if (!still) mist.add(x, y, 0.22, 0.18, color, 0.13 * str, 5 * f + t)
    p.add(x, y + 0.02 * Math.sin(31 * i + t * 60), 0.084, 0.06, color, str)
    if (!i) p.add(x, y, 0.095, 0.095, hot, 1 - hit)
  }
  if (t >= 0.5 && !still)
    for (let i = 0; i < 150; i++) {
      const r = hit ** 0.62 * (0.16 + (0.32 * (i % 13)) / 13),
        x = target.x + r * Math.cos(i * 4),
        y = target.y + r * Math.sin(i * 4)
      mist.add(x, y, 0.27, 0.27, color, 0.24 * (1 - hit), i + t)
      p.add(x, y, 0.047, 0.012, i % 5 ? color : hot, 1 - hit, i * 4)
    }
}
