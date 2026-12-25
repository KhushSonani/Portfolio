import { watchGeometry } from '../engine/geometry'
import { useEffect, useRef } from 'react'
import { useEngine } from '../engine/store'
import { fold } from './foldConfig'
import css from './Contact.module.css'

const c = fold.hotspot
export function FoldTrigger({
  active,
  setActive,
}: {
  active: boolean
  setActive: (v: boolean) => void
}) {
  const ref = useRef<HTMLButtonElement>(null)
  const reduced = useEngine((s) => s.reducedMotion)
  const hover = useRef(false)
  const pointer = useRef({ x: -Infinity, y: -Infinity })
  useEffect(() => {
    const button = ref.current!
    let dwell = 0,
      leave = 0,
      { x, y } = pointer.current
    const events = new AbortController(),
      options = { signal: events.signal, passive: true, capture: true }
    const cancel = () => {
      clearTimeout(dwell)
      dwell = 0
    }
    const distance = () => {
      const b = button.getBoundingClientRect()
      return Math.hypot(x - b.left - b.width / 2, y - b.top - b.height / 2) - b.width / 2
    }
    function check() {
      const d = distance()
      if (d > 0) cancel()
      if (d <= c.gracePx) {
        clearTimeout(leave)
        leave = 0
      } else if (hover.current && !leave)
        leave = window.setTimeout(() => {
          leave = 0
          if (hover.current && distance() > c.gracePx) {
            hover.current = false
            setActive(false)
          }
        }, c.closeMs)
    }
    function move(e: PointerEvent) {
      if (reduced || !e.isTrusted || e.pointerType !== 'mouse' || e.buttons) return
      if (e.clientX === x && e.clientY === y) return
      x = e.clientX
      y = e.clientY
      pointer.current = { x, y }
      if (!hover.current && !dwell && e.target !== button) return
      check()
      if (active || dwell || e.target !== button || distance() > 0) return
      dwell = window.setTimeout(() => {
        cancel()
        if (distance() <= 0 && document.elementFromPoint(x, y) === button) {
          hover.current = true
          setActive(true)
        }
      }, c.dwellMs)
    }
    function outside(e: PointerEvent) {
      if (e.target !== button) {
        cancel()
        hover.current = false
        setActive(false)
      }
    }
    function scroll() {
      cancel()
      if (active && hover.current) check()
    }
    function exit() {
      x = y = -Infinity
      pointer.current = { x, y }
      check()
    }
    if (!active) hover.current = false
    window.addEventListener('pointermove', move, options)
    window.addEventListener('pointerdown', outside, options)
    const stop = watchGeometry([button, button.parentElement!], scroll)
    document.documentElement.addEventListener('pointerleave', exit, { signal: events.signal })
    window.addEventListener('blur', exit, options)
    window.addEventListener(
      'keydown',
      (e) => {
        if (e.key === 'Escape') cancel()
      },
      options,
    )
    return () => {
      stop()
      events.abort()
      cancel()
      clearTimeout(leave)
    }
  }, [active, reduced, setActive])
  return (
    <button
      ref={ref}
      type="button"
      className={css.hotspot}
      data-fold-ignore=""
      aria-label="Open the mirror-dimension fold"
      aria-pressed={active}
      style={{
        left: c.x * 100 + '%',
        top: c.y * 100 + '%',
        width: 2 * c.radius * c.scale * 100 + '%',
      }}
      onClick={(e) => {
        if (!reduced && e.detail && (e.nativeEvent as PointerEvent).pointerType === 'mouse') return
        hover.current = false
        setActive(!active)
      }}
    >
      <i className="hotspot-pulse" aria-hidden="true" />
    </button>
  )
}
