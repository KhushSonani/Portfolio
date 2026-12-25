import { useEffect, useRef, type CSSProperties, type MouseEvent } from 'react'
import { useEngine } from '../engine/store'
import { cue } from '../engine/audio'
import { convert } from '../theme/convert'
import { heroFigure } from '../data/hero'
import { locket as c } from '../data/locket'
import css from './TimeStone.module.css'

const { pendant } = heroFigure
const style = {
  left: pendant.x * 100 + '%',
  top: pendant.y * 100 + '%',
  width: c.widthPercent + '%',
} as CSSProperties

export function TimeStone() {
  const green = useEngine((s) => s.theme === 'green')
  const stop = useRef<() => void>()
  useEffect(() => () => stop.current?.(), [])
  function toggle(event: MouseEvent<HTMLButtonElement>) {
    if (stop.current) return
    cue(green ? 'time-rewind' : 'time-stone-open')
    const button = event.currentTarget
    const reduced = useEngine.getState().reducedMotion
    const animations: Animation[] = []
    function cleanup() {
      animations.forEach((a) => a.cancel())
      delete button.dataset.cast
      delete button.dataset.direction
      stop.current = undefined
    }
    stop.current = cleanup
    async function wave() {
      const box = button.getBoundingClientRect()
      const x = box.left + box.width / 2,
        y = box.top + box.height / 2
      await convert({ x, y }, 'stone')
    }
    if (reduced) {
      void wave().finally(cleanup)
      return
    }
    if (navigator.maxTouchPoints > 0) navigator.vibrate?.(20)
    button.dataset.direction = green ? 'close' : 'open'
    button.dataset.cast = String(performance.now())
    const animate = (selector: string, frames: [number, Keyframe][]) => {
      const node = button.querySelector(selector)!
      animations.push(
        node.animate(
          frames.map(([ms, frame]) => ({
            ...frame,
            offset: ms / c.totalMs,
            easing: 'ease-out',
          })),
          { duration: c.totalMs, fill: 'both' },
        ),
      )
    }
    const off = { opacity: 0 },
      on = { opacity: 1 }
    const start = green ? c.totalMs - c.openMs : c.flareMs
    const mid = green ? c.totalMs - c.halfMs : c.halfMs
    const end = green ? c.totalMs - c.flareMs : c.openMs
    const turn = {
      transform: 'perspective(600px) rotateY(' + (green ? -1 : 1) * c.twistDegrees + 'deg)',
    }
    const flat = { transform: 'perspective(600px) rotateY(0deg)' }
    animate(green ? '.' + css.open : '.' + css.closed, [
      [0, on],
      [start, { ...on, ...flat }],
      [mid, { ...off, ...turn }],
      [c.totalMs, off],
    ])
    animate('.' + css.half, [
      [0, off],
      [start, { ...off, ...turn }],
      [mid, { ...on, ...flat }],
      [end, { ...off, ...turn }],
      [c.totalMs, off],
    ])
    animate(green ? '.' + css.closed : '.' + css.open, [
      [0, off],
      [mid, { ...off, ...turn }],
      [end, { ...on, ...flat }],
      [c.totalMs, on],
    ])
    animate('.' + css.hint, [
      [0, { opacity: 0.55, transform: 'scale(1.38)' }],
      [c.flareMs, { opacity: 0, transform: 'scale(.8)' }],
      [c.totalMs, off],
    ])
    animate('.' + css.flare, [
      [0, off],
      [c.flareMs, on],
      [c.halfMs, { opacity: 0.45 }],
      [c.waveMs, on],
      [c.waveEndMs, off],
      [c.totalMs, off],
    ])
    animate('.' + css.beam, [
      [0, off],
      [c.halfMs, off],
      [c.openMs, on],
      [c.waveEndMs, off],
      [c.totalMs, off],
    ])
    void wave().finally(cleanup)
  }
  return (
    <button
      data-locket=""
      className={css.stone}
      style={style}
      type="button"
      aria-label="Time Stone"
      aria-pressed={green}
      aria-description={
        green
          ? 'Close Eye of Agamotto and rewind to Sanctum'
          : 'Open Eye of Agamotto and turn the world green'
      }
      onClick={toggle}
    >
      <span className={css.jewel} aria-hidden="true">
        <span className={css.hint + " hotspot-pulse"} />
        {['closed', 'half', 'open'].map((state) => {
          const path = '/art/locket/locket_' + state
          return (
            <picture key={state} className={css[state]}>
              <img src={path + '.png'} alt="" />
            </picture>
          )
        })}
        <span className={css.flare} />
        <span className={css.beam} />
      </span>
    </button>
  )
}
