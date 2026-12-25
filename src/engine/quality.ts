import { create } from 'zustand'
type Tier = 'high' | 'medium' | 'low'
const device = navigator as Navigator & {
  deviceMemory?: number
  connection?: { saveData?: boolean }
}
const cores = device.hardwareConcurrency || 4
const mobile = matchMedia('(pointer:coarse),(max-width:700px)')
function detect(): Tier {
  if (device.connection?.saveData || cores <= 2 || (device.deviceMemory ?? 8) <= 2) return 'low'
  return !mobile.matches && cores >= 8 ? 'high' : 'medium'
}
const key = 'portfolio.lite'
function preference() {
  try {
    return localStorage.getItem(key) === 'true'
  } catch {
    return false
  }
}
export const quality = create<{ tier: Tier; lite: boolean; toggle: () => void }>((set) => ({
  tier: detect(),
  lite: preference(),
  toggle: () =>
    set(({ lite }) => {
      try {
        localStorage.setItem(key, String(!lite))
      } catch {
        /* Session only */
      }
      return { lite: !lite }
    }),
}))
export function sampleFrames() {
  let frame = 0,
    start = 0,
    count = 0
  function sample(now: number) {
    if (document.hidden) {
      count = start = 0
    } else if (!start) start = now
    else if (++count === 60) {
      const fps = 60000 / (now - start)
      if (fps < 30) quality.setState({ tier: 'low' })
      else if (fps < 50 && quality.getState().tier === 'high') quality.setState({ tier: 'medium' })
      return
    }
    frame = requestAnimationFrame(sample)
  }
  frame = requestAnimationFrame(sample)
  return () => cancelAnimationFrame(frame)
}
