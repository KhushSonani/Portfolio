import { useLayoutEffect, useSyncExternalStore, useRef, type ReactNode } from 'react'
import { useLocation } from 'react-router-dom'
import { motion, useEngine } from './store'
import { trackStages } from './stages'
import { audioBars, audioStatus, observeAudio, unlock, watchAudio } from './audio'

export function Engine({ children }: { children: ReactNode }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const content = useRef<HTMLDivElement>(null)
  const audio = useEngine((state) => state.audioOn)
  const label = useSyncExternalStore(observeAudio, audioStatus)
  const running = label === 'on'
  const audible = audio && running
  const icon = useRef<SVGSVGElement>(null)
  const enabling = useRef(false)
  const reduced = useEngine((s) => s.reducedMotion)
  useLayoutEffect(() => {
    if (!running || reduced) return
    const bars = icon.current!.querySelectorAll('rect')
    let frame = 0
    function draw(t: number) {
      const values = audioBars()
      bars.forEach(
        (bar, i) =>
          (bar.style.transform =
            'scaleY(' +
            (0.45 + 0.13 * Math.sin(t * 0.004 + i * 2) + values[1 + i * 4] / 255) +
            ')'),
      )
      frame = requestAnimationFrame(draw)
    }
    frame = requestAnimationFrame(draw)
    return () => {
      cancelAnimationFrame(frame)
      bars.forEach((bar) => bar.style.removeProperty('transform'))
    }
  }, [running, reduced])
  const { pathname } = useLocation()

  useLayoutEffect(() => trackStages(content.current!), [pathname])
  useLayoutEffect(() => {
    const surface = canvas.current!
    const resize = () => {
      const ratio = Math.min(devicePixelRatio, 1.5)
      surface.width = Math.round(surface.clientWidth * ratio)
      surface.height = Math.round(surface.clientHeight * ratio)
    }
    const observer = new ResizeObserver(resize)
    observer.observe(surface)
    resize()
    const updateMotion = () => useEngine.setState({ reducedMotion: motion.matches })
    motion.addEventListener('change', updateMotion)
    const stop = watchAudio()
    return () => {
      observer.disconnect()
      motion.removeEventListener('change', updateMotion)
      stop()
    }
  }, [])

  return (
    <>
      <canvas ref={canvas} aria-hidden="true" className="scene" />
      <div className="content" ref={content}>
        {children}
      </div>
      <button
        className="sound"
        title="Sound"
        aria-label={'Sound ' + label}
        data-state={audible ? 'playing' : audio ? 'pending' : 'muted'}
        onPointerDown={() => {
          enabling.current = audio && !running
        }}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') enabling.current = audio && !running
        }}
        aria-pressed={audible}
        onClick={() => {
          if (!audio || (running && !enabling.current)) useEngine.getState().toggleAudio()
          enabling.current = false
          unlock()
        }}
      >
        <svg ref={icon} aria-hidden="true" viewBox="0 0 44 44" fill="none" stroke="currentColor">
          <circle cx="22" cy="22" r="18" strokeDasharray="7 2 1 2" />
          <circle cx="22" cy="22" r="15.5" />
          <path d="M19 6l3-4 3 4-3 3zM19 38l3 4 3-4-3-3zM6 19l-4 3 4 3 3-3zM38 19l4 3-4 3-3-3z" />
          {[12, 21, 15].map((h, i) => (
            <rect
              key={i}
              x={15 + i * 6}
              y={22 - h / 2}
              width="2"
              height={h}
              rx="1"
              fill="currentColor"
            />
          ))}
          {!audio && <path d="M7 7L37 37" strokeWidth="1.6" />}
        </svg>
      </button>
    </>
  )
}
