import { create } from 'zustand'

export type Theme = 'sanctum' | 'green'
export type Point = { x: number; y: number }
type Trigger = Point & { name: string }
export const motion = matchMedia('(prefers-reduced-motion: reduce)')
const key = 'portfolio.audioOn'

function initialAudio() {
  try { return localStorage.getItem(key) !== 'false' }
  catch { return true }
}

interface Engine {
  theme: Theme
  reducedMotion: boolean
  audioOn: boolean
  stage: string | null
  progress: number
  fx: Trigger | null
  trigger: (event: Trigger) => void
  toggleAudio: () => void
}

export const useEngine = create<Engine>((set) => ({
  theme: 'sanctum',
  reducedMotion: motion.matches,
  audioOn: initialAudio(),
  stage: null,
  progress: 0,
  fx: null,
  trigger: event => set({ fx: { ...event } }),
  toggleAudio: () => set(({ audioOn }) => {
    try { localStorage.setItem(key, String(!audioOn)) }
    catch { /* Session-only choice when storage is blocked. */ }
    return { audioOn: !audioOn }
  }),
}))
