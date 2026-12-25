import { useEngine } from './store'
import { manifest, type Cue } from '../audio/manifest'

let context: AudioContext | undefined, master: GainNode | undefined
let meter: AnalyserNode | undefined
const bins = new Uint8Array(32)
export function audioBars() {
  meter?.getByteFrequencyData(bins)
  return bins
}
const cache = new Map<string, Promise<AudioBuffer | null>>()
const active = new Set<() => void>()
const status = new EventTarget()
export function audioRunning() {
  return context?.state === 'running' && !document.hidden && useEngine.getState().audioOn
}
export function audioStatus() {
  if (!useEngine.getState().audioOn) return 'muted'
  if (document.hidden) return 'paused'
  if (!window.AudioContext) return 'unavailable'
  return audioRunning() ? 'on' : 'off, tap to enable'
}
export function observeAudio(listener: () => void) {
  status.addEventListener('change', listener)
  return () => status.removeEventListener('change', listener)
}
function notify() {
  status.dispatchEvent(new Event('change'))
}
export function unlock() {
  if (!useEngine.getState().audioOn || document.hidden || !window.AudioContext) return
  if (!context) {
    try {
      context = new AudioContext()
      master = context.createGain()
      master.gain.value = 0.6
      const limiter = context.createDynamicsCompressor()
      limiter.threshold.value = -6
      limiter.knee.value = 0
      limiter.ratio.value = 20
      meter = context.createAnalyser()
      meter.fftSize = 64
      master.connect(limiter).connect(meter).connect(context.destination)
      context.onstatechange = notify
    } catch {
      return
    }
  }
  const ready = context.state === 'running' ? Promise.resolve() : context.resume()
  void ready.then(notify).catch(notify)
  notify()
}

function load(path: string, ctx: AudioContext) {
  let pending = cache.get(path)
  if (!pending) {
    pending = fetch(path)
      .then(async (response) => {
        if (!response.ok) return null
        const buffer = await ctx.decodeAudioData(await response.arrayBuffer())
        let first = buffer.length,
          peak = 0
        for (let i = 0; i < buffer.numberOfChannels; i++) {
          const samples = buffer.getChannelData(i)
          for (let j = 0; j < samples.length; j++) {
            const value = Math.abs(samples[j])
            if (value > 0.001 && j < first) first = j
            peak = Math.max(peak, value)
          }
        }
        if (first === buffer.length) return null
        // Preserve the complete two-second tick grid, including its leading rest.
        if (path === manifest['clock-tick-loop'].paths[0]) first = 0
        // Trim the recorded attack and equalise peaks without generating any audio.
        const clip = ctx.createBuffer(
          buffer.numberOfChannels,
          buffer.length - first,
          buffer.sampleRate,
        )
        for (let i = 0; i < buffer.numberOfChannels; i++) {
          const channel = clip.getChannelData(i)
          channel.set(buffer.getChannelData(i).subarray(first))
          for (let j = 0; j < channel.length; j++) channel[j] /= peak
        }
        return clip
      })
      .catch(() => null)
    cache.set(path, pending)
  }
  return pending
}

export function cue(id: Cue, variant = 0, rampSeconds = 0) {
  const ctx = context,
    output = master,
    spec = manifest[id]
  const path = spec.paths[variant % spec.paths.length]
  const started = ctx?.currentTime ?? 0
  if (!ctx || !output || !path || !audioRunning()) return () => {}
  const sources = new Set<AudioBufferSourceNode>()
  const gain = ctx.createGain()
  gain.connect(output)
  const jitter = () => 1 + (Math.random() * 2 - 1) * spec.variation
  const rate = jitter()
  gain.gain.value = spec.volume * jitter()
  function stop() {
    if (!active.delete(stop)) return
    const now = ctx!.currentTime
    gain.gain.setTargetAtTime(0, now, 0.005)
    for (const s of sources) s.stop(now + 0.025)
  }
  active.add(stop)
  void load(path, ctx).then((buffer) => {
    if (!buffer || !active.has(stop)) {
      stop()
      return
    }
    const at = ctx.currentTime
    const source = ctx.createBufferSource()
    source.buffer = buffer
    source.playbackRate.value = rate
    if (rampSeconds > 0) {
      const progress = Math.min(1, (at - started) / rampSeconds)
      source.playbackRate.setValueAtTime(rate * (1 + 2 * progress), at)
      source.playbackRate.linearRampToValueAtTime(rate * 3, Math.max(at, started + rampSeconds))
    }
    source.loop = spec.loop
    source.connect(gain)
    sources.add(source)
    source.onended = () => {
      sources.delete(source)
      stop()
    }
    source.start(at)
  })
  return stop
}

export function watchAudio() {
  const events = new AbortController()
  const options = { capture: true, signal: events.signal }
  const sync = () => {
    if (document.hidden) void context?.suspend().catch(notify)
    if (!useEngine.getState().audioOn) {
      for (const stop of active) stop()
      notify()
    } else if (document.hidden) notify()
    else unlock()
  }
  const unsubscribe = useEngine.subscribe((s, p) => {
    if (s.audioOn !== p.audioOn) sync()
  })
  function gesture(e: Event) {
    if (!e.isTrusted || audioRunning()) return
    unlock()
  }
  for (const name of ['pointerdown', 'touchstart', 'keydown'])
    window.addEventListener(name, gesture, options)
  document.addEventListener('visibilitychange', sync, options)
  window.addEventListener(
    'click',
    (e) => {
      if (e.isTrusted && e.target instanceof Element && !e.target.closest('[data-stage=arsenal]') && e.target.closest('button:not(.sound)'))
        cue('ui-click')
    },
    options,
  )
  sync()
  return () => {
    events.abort()
    unsubscribe()
    for (const stop of active) stop()
  }
}

export function clockSweep(durationMs: number) {
  const ticks = cue('clock-tick-loop', 0, durationMs / 1000)
  const rush = cue('time-sweep')
  return () => {
    ticks()
    rush()
    cue('time-resume')
  }
}

export function visionSound() {
  const stops = [cue('theme-convert-sweep')]
  return {
    chime(i: number) {
      stops.push(cue('orb-chime', i))
    },
    stop() {
      stops.forEach((stop) => stop())
    },
  }
}
export function foldAudio() {
  const open = cue('fold-open')
  return {
    reverse() {
      open()
      cue('fold-close')
    },
    stop: open,
  }
}
