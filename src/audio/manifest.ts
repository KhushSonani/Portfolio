// Only files present at dev-server startup or build time can be requested.
declare const __RECORDINGS__: string[]
const recordings = new Set(__RECORDINGS__)
function recording(id: string, volume: number, loop = false, variants = 1) {
  const paths = Array.from({ length: variants }, (_, i) => {
    const file = id + (variants > 1 ? '-' + (i + 1) : '') + '.mp3'
    return recordings.has(file) ? '/audio/' + file : null
  })
  return { paths, volume, loop, variation: 0.03 }
}
export const manifest = {
  'ring-whoosh': recording('ring-whoosh', 0.11),
  'ring-hover': recording('ring-hover', 0.048),
  'time-stone-open': recording('time-stone-open', 0.11),
  'time-rewind': recording('time-rewind', 0.11),
  'theme-convert-sweep': recording('theme-convert-sweep', 0.11),
  'clock-tick-loop': recording('clock-tick-loop', 0.04, true),
  'time-sweep': recording('time-sweep', 0.11),
  'time-resume': recording('time-resume', 0.11),
  'fold-open': recording('fold-open', 0.11),
  'fold-close': recording('fold-close', 0.11),
  'orb-chime': recording('orb-chime', 0.074, false, 3),
  'ui-click': recording('ui-click', 0.04),
} as const
export type Cue = keyof typeof manifest
