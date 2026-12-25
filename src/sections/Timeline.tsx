import { useEffect, useRef } from 'react'
import { timeline } from '../data/timeline'
import { useEngine } from '../engine/store'
import css from './Timeline.module.css'

export function Timeline() {
  const list = useRef<HTMLOListElement>(null)
  const reduced = useEngine((s) => s.reducedMotion)
  useEffect(() => {
    const node = list.current!
    if (reduced || !window.IntersectionObserver) return
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          const row = entry.target as HTMLElement
          // Preserve milestones already passed, including on a restored scroll position.
          row.dataset.reached = String(entry.isIntersecting || entry.boundingClientRect.top < 0)
        }
      },
      { rootMargin: '0px 0px -12% 0px' },
    )
    for (const row of node.children) observer.observe(row)
    node.dataset.tracked = 'true'
    return () => {
      observer.disconnect()
      delete node.dataset.tracked
    }
  }, [reduced])
  return (
    <section data-stage="timeline" className={css.timeline} aria-labelledby="journey">
      <header>
        <p>2023 — 2027</p>
        <h2 id="journey">Timeline</h2>
      </header>
      <ol ref={list}>
        {timeline.map((entry) => (
          <li key={entry.title}>
            <div className={css.marker} aria-hidden="true" />
            <div className={css.entry}>
              {entry.date && <p className={css.date}>{entry.date}</p>}
              <h3>{entry.title}</h3>
              {entry.detail && <p>{entry.detail}</p>}
            </div>
          </li>
        ))}
      </ol>
    </section>
  )
}
