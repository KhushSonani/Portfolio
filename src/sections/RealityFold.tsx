import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { useEngine } from '../engine/store'
import { quality } from '../engine/quality'
import { fold } from './foldConfig'
import css from './RealityFold.module.css'

export function RealityFold({ active, cancel }: { active: boolean; cancel: () => void }) {
  const [mounted, setMounted] = useState(false)
  const [flash, setFlash] = useState(false)
  const host = useRef<HTMLDivElement>(null)
  const closing = useRef(false),
    end = useRef(cancel)
  const reduced = useEngine((s) => s.reducedMotion)
  const lite = quality((s) => s.lite)
  useEffect(() => {
    end.current = cancel
  })
  const theme = useEngine((s) => s.theme)
  const marker = useRef<HTMLSpanElement>(null)
  type Prepared = Awaited<ReturnType<typeof import('./foldSession').prepareFold>>
  const cache = useRef<Prepared | null>(null)
  const pending = useRef<((value: Prepared | null) => void) | null>(null)
  useLayoutEffect(() => {
    if (reduced) return
    const section = marker.current!.closest<HTMLElement>('[data-stage]')!
    let visible = false,
      generation = 0,
      timer = 0
    const schedule = () => {
      if (!visible) return
      const id = ++generation
      clearTimeout(timer)
      timer = window.setTimeout(() => {
        const warm = async () => {
          if (id !== generation || (host.current && cache.current)) return
          try {
            const { prepareFold } = await import('./foldSession')
            if (id !== generation) return
            const next = await prepareFold(section, lite)
            if (id !== generation || (host.current && cache.current)) {
              next.dispose()
              return
            }
            cache.current?.dispose()
            cache.current = next
            pending.current?.(next)
          } catch (error) {
            if (import.meta.env.DEV) console.warn('Fold pre-capture failed', error)
            if (id === generation) pending.current?.(null)
          }
        }
        if (window.requestIdleCallback) window.requestIdleCallback(warm, { timeout: 100 })
        else void warm()
      }, 0)
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        visible = entry.isIntersecting
        if (visible) schedule()
      },
      { rootMargin: '160px' },
    )
    observer.observe(section)
    const size = new ResizeObserver(schedule)
    size.observe(section)
    window.addEventListener('resize', schedule)
    section.addEventListener('load', schedule, true)
    return () => {
      generation++
      clearTimeout(timer)
      observer.disconnect()
      size.disconnect()
      window.removeEventListener('resize', schedule)
      section.removeEventListener('load', schedule, true)
      cache.current?.dispose()
      cache.current = null
    }
  }, [lite, reduced, theme])
  useLayoutEffect(() => {
    closing.current = !active
    if (active) setMounted(true)
  }, [active])
  useLayoutEffect(() => {
    if (!mounted) return
    const controller = new AbortController()
    const { signal } = controller
    const element = host.current!
    const target = element.closest('footer')
    // A focused edge control can pan the overflow-hidden stage on mobile.
    // Align its snapshot and the live ring hit targets before measuring them.
    const stage = target?.closest('main')
    if (stage?.scrollLeft) stage.scrollLeft = 0
    if (target?.scrollLeft) target.scrollLeft = 0
    function finish() {
      if (signal.aborted) return
      setMounted(false)
      end.current()
    }
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        finish()
      }
    }
    window.addEventListener('keydown', key, { signal })
    window.addEventListener('resize', finish, { signal })
    window.addEventListener('pagehide', finish, { signal })
    let timer: number | undefined
    function fade() {
      if (signal.aborted) return
      setFlash(true)
      timer = window.setTimeout(finish, fold.fadeMs)
    }
    if (reduced) fade()
    else {
      const start = (prepared: Prepared | null) => {
        if (signal.aborted) return
        pending.current = null
        if (!prepared) return fade()
        setFlash(false)
        prepared.play(element, signal, () => closing.current, finish)
      }
      if (cache.current) start(cache.current)
      else {
        setFlash(true)
        pending.current = start
      }
    }
    return () => {
      pending.current = null
      controller.abort()
      clearTimeout(timer)
      setFlash(false)
    }
  }, [mounted, reduced, lite, theme])
  const markerNode = <span hidden ref={marker} data-fold-ignore="" />
  if (!mounted) return markerNode
  const content = (
    <div data-fold-ignore="" className={css.local}>
      <div aria-hidden="true" ref={host} className={css.surface} />
      {flash && <div className={css.flash} style={{ animationDuration: fold.fadeMs + 'ms' }} />}

    </div>
  )
  return (
    <>
      {markerNode}
      {content}
    </>
  )
}
