export const effects = [
  'Ten Rings',
  'Smoke',
  'Cursor trail',
  'Sigils',
  'Portal',
  'Hex bolt',
] as const
export const modes = ['Orbit', 'Burst', 'Launch', 'Return', 'Merge', 'Chain'] as const
export type Mode = (typeof modes)[number]
export type Options = {
  effect: (typeof effects)[number]
  mode: Mode
  source: 'Strange' | 'Wanda' | 'Both'
  speed: number
  size: number
  glow: number
  lite: boolean
  paused: boolean
}
export const tau = Math.PI * 2
export const clamp = (n: number) => Math.max(0, Math.min(1, n))
export function token(name: string) {
  return getComputedStyle(document.documentElement)
    .getPropertyValue('--' + name)
    .trim()
}
