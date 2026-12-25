import { useEffect, useLayoutEffect, useRef } from 'react'
import { Logo } from './Logo'
import { Vitals } from '../sections/Vitals'
import { Arsenal } from '../sections/Arsenal'
import { Contact } from '../sections/Contact'
import { Projects } from '../sections/Projects'
import { About } from '../sections/About'
import { Timeline } from '../sections/Timeline'
import { Hero } from '../sections/Hero'
import type { mountHero } from '../sections/heroScene'
import css from './Home.module.css'

export default function Home() {
  const page = useRef<HTMLElement>(null)
  // Keep the single mist layer aligned without changing any stage's scroll box.
  useLayoutEffect(() => {
    const root = page.current!
    const stages = Array.from(root.querySelectorAll('[data-stage]'))
    const align = () => {
      const origin = root.getBoundingClientRect().top
      const bands = stages.slice(1).map((stage) => {
        const y = stage.getBoundingClientRect().top - origin
        return 'var(--mist-band) 0 calc(' + y + 'px - var(--half-seam)) / 100% var(--seam-height) no-repeat'
      })
      root.style.setProperty('--bands', bands.join(','))
    }
    const resize = new ResizeObserver(align)
    stages.forEach((stage) => resize.observe(stage))
    align()
    return () => resize.disconnect()
  }, [])
  const fx = useRef<ReturnType<typeof mountHero>>()
  useEffect(() => {
    const root = page.current!
    const canvas = document.querySelector<HTMLCanvasElement>('canvas.scene')!
    let live = true
    function lost() {
      fx.current?.dispose()
      fx.current = undefined
    }
    canvas.addEventListener('webglcontextlost', lost)
    import('../sections/heroScene')
      .then(({ mountHero }) => {
        if (live) fx.current = mountHero(canvas, root)
      })
      .catch(() => {
        if (live) lost()
      })
    return () => {
      live = false
      canvas.removeEventListener('webglcontextlost', lost)
      fx.current?.dispose()
      fx.current = undefined
    }
  }, [])

  return (
    <main ref={page} data-home="" className={css.page}>
      <Hero />
      <Timeline />
      <Vitals />
      <About />
      <Arsenal />
      <Projects />
      <Contact />
      <Logo />
    </main>
  )
}
