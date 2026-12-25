import { mixAt, wave } from './convert'
import { token } from '../fx/types'

export function paintEnergy(ctx: CanvasRenderingContext2D, from: string) {
  const green = token('green-energy')
  const color = (amount: number) => 'color-mix(in oklab,' + from + ',' + green + ' ' + amount * 100 + '%)'
  if (!wave.feather) return color(wave.mix)
  const rect = ctx.canvas.getBoundingClientRect()
  const x = wave.x - rect.left, y = wave.y - rect.top
  const g = ctx.createRadialGradient(x, y, 0, x, y, Math.max(1, wave.radius))
  for (let i = 0; i <= 32; i++) {
    const t = i / 32
    g.addColorStop(t, color(mixAt(wave.x + wave.radius * t, wave.y)))
  }
  return g
}
