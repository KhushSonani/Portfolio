import { clamp, tau } from './types'

interface SparkSink<C> {
  add(x:number, y:number, w:number, h:number, color:C, alpha:number, angle?:number): void
  line(x:number, y:number, u:number, v:number, width:number, color:C, alpha:number): void
}

const timing = {
  glowTail: 0.5,
  shockDuration: 0.64,
  ignite: 3.2,
  enter: 5,
  end: 6,
}
export const sparkSettings = {
  projectDesktop: 520,
  projectMobile: 260,
  driftRate: 0.035,
  desktop: 2300,
  mobile: 930,
  weakScale: 0.5,
  slowFrameMs: 26,
  gravity: 0.84,
  travel: 0.63,
}
export function ease(n: number) {
  const x = clamp(n)
  return x * x * (3 - 2 * x)
}
export function drawPortal<C>(
  p: SparkSink<C>,
  t: number,
  count: number,
  color: C,
  hot: C,
  strength = 1,
  continuous = false,
) {
  if (strength <= 0) return
  const after = Math.max(0, t - timing.ignite)
  const intensity = continuous ? 1 : 1 - ease((t - timing.enter) / (0.93 * (timing.end - timing.enter)))
  for (let side = -1; side <= 1; side += 2) {
    const glow = continuous ? 0 : strength * (1 - ease(after / timing.glowTail))
    p.add(0, 1, 1, 1, color, glow * 0.79)
    p.add(0, 1, 0.27, 0.27, hot, glow)
    for (let i = 0; i < count / 2; i++) {
      const seed = (i * 0.75487766) % 1
      const age = (i * 0.41421356 + t * (1.2 + seed)) % 1
      if (continuous) {
        const ember = i % 13 === 0
        const speed = 0.17 + seed * sparkSettings.travel
        const angle = side * Math.PI * seed + t * 0.62
        const flicker = 0.8 + 0.2 * Math.sin(t * 28 + i)
        const opacity = strength * flicker * (1 - age ** 2)
        // Sample earlier points on the rotating trajectory for a tapered shutter trail.
        let x = 0, y = 0
        for (let j = 0; j <= 4; j++) {
          const u = Math.max(0, age - j * (0.018 + seed * 0.035))
          const a = angle + u * speed
          const r = 1 + 0.014 * Math.sin(i * 87) + u * u * (0.04 + seed * 0.16)
          const px = Math.cos(a) * r
          const py = Math.sin(a) * r + (ember ? sparkSettings.gravity * u ** 3 : 0)
          if (j) p.line(x,y,px,py,0.006, i % 5 ? color : hot, opacity * (5-j)/4)
          else if (i % 3 === 0) p.add(px,py,0.038,0.038,color,opacity * 0.3)
          x = px
          y = py
        }
        continue
      }
      const a = side * Math.PI * (1 - seed) + after * 2.6
      const c = Math.cos(a),
        s = Math.sin(a)
      const travel = age ** 2.6 * sparkSettings.travel * ((i * 0.38197) % 1)
      const r = 1 + 0.025 * Math.sin(i * 64 + t * 10) + travel * 0.55
      const px = s * r + side * c * travel,
        py = -c * r + side * s * travel - sparkSettings.gravity * age ** 4
      const len = 0.02 + age * 0.11
      const alpha = strength * intensity * (1 - age * 0.69)
      p.line(
        px,
        py,
        px + side * c * len,
        py + (side * s - age) * len,
        0.032,
        i % 5 ? color : hot,
        alpha,
      )
      if (i % 5 === 0) p.add(px, py, 0.32, 0.32, color, 0.24 * alpha)
    }
  }
  if (continuous) return
  const shock = after / timing.shockDuration
  if (shock > 0 && shock < 1) {
    p.add(0, 0, 5, 5, hot, (1 - shock) ** 9)
    for (let i = 0; i < 160; i++) {
      const a = (i * tau) / 160,
        r = 1 + shock * 2.7
      p.add(Math.sin(a) * r, Math.cos(a) * r, 0.29, 0.08, color, (1 - shock) ** 2, a)
    }
  }
}

