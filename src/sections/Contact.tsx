import { watchGeometry } from '../engine/geometry'
import { useEffect, useRef, useState } from 'react'
import { profile, vitals } from '../data/profile'
import { quality, sampleFrames } from '../engine/quality'
import { useEngine } from '../engine/store'
import { dissolve } from './contactDust'
import { cue } from '../engine/audio'
import { FoldTrigger } from './FoldTrigger'
import { RealityFold } from './RealityFold'
import css from './Contact.module.css'

const flightMs = 320
const h = profile.handles
const links = [
  ['Email', profile.email, 'mailto:' + profile.email, 'M3 5h18v14H3z M3 6l9 7 9-7'],
  ['LinkedIn', h.linkedin, vitals.linkedin.url, 'M4 9v11M4 4v1M10 20V9m0 5a5 5 0 0 1 10 0v6'],
  ['GitHub', h.github, vitals.github.url, 'M7 7l-5 5 5 5m10-10 5 5-5 5M14 4l-4 16'],
  [
    'Codolio',
    h.codolio,
    vitals.codolioUrl,
    'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',
  ],
  ['Resume', 'Resume PDF', profile.resumeUrl, 'M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5'],
] as const

function ContactRings({
  near,
  reduced,
  lite,
  charged,
}: {
  near: boolean
  reduced: boolean
  lite: boolean
  charged: boolean
}) {
  const nav = useRef<HTMLElement>(null)
  useEffect(() => {
    const el = nav.current!
    if (!near) return
    let live = true
    let cleanup: (() => void) | undefined
    void import('./contactOrbit')
      .then(({ mountOrbit }) => {
        if (live) cleanup = mountOrbit(el, reduced, lite, flightMs)
      })
      .catch(() => {
        /* Static links remain usable without WebGL. */
      })
    return () => {
      live = false
      cleanup?.()
    }
  }, [near, reduced, lite])

  return (
    <nav
      ref={nav}
      data-fold-ignore=""
      className={css.orbit}
      aria-label="Contact links"
      data-charged={charged}
      data-lite={lite}
    >
      <canvas aria-hidden="true" />
      <canvas aria-hidden="true" data-arcs="" />
      {links.map(([label, detail, url, icon]) => {
        const external = !url.startsWith('mailto:')
        return (
          <a
            key={label}
            href={url}
            onPointerEnter={(e) => {
              if (e.pointerType === 'mouse') cue('ring-hover')
            }}
            onFocus={(e) => {
              if (e.target.matches(':focus-visible')) cue('ring-hover')
            }}
            aria-label={label + ', ' + detail}
            target={external ? '_blank' : undefined}
            rel={external ? 'noopener noreferrer' : undefined}
            onKeyDown={(e) => {
              if (e.key === ' ') {
                e.preventDefault()
                if (!e.repeat) e.currentTarget.click()
              }
            }}
            onClick={(e) => {
              cue('ring-whoosh')
              if (
                reduced ||
                e.ctrlKey ||
                e.metaKey ||
                e.shiftKey ||
                e.altKey ||
                matchMedia('(pointer:coarse),(max-width:700px)').matches
              )
                return
              const a = e.currentTarget
              if (a.dataset.launch) {
                e.preventDefault()
                return
              }
              // Let the native link preserve new-tab security and browser preferences.
              a.dataset.launch = String(performance.now())
              window.setTimeout(() => delete a.dataset.launch, flightMs)
            }}
          >
            <span>
              <svg
                aria-hidden="true"
                width="22"
                height="22"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth="2"
                fill="none"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d={icon} />
              </svg>
              {label}
            </span>
            <i className="hotspot-pulse" aria-hidden="true" />
            <small>{detail}</small>
          </a>
        )
      })}
    </nav>
  )
}

const silhouettes = new WeakMap<HTMLImageElement, ImageData>()
function onWanda(root: HTMLElement, x: number, y: number) {
  const image = root.querySelectorAll('img')[1]
  if (!image.naturalWidth) return false
  let mask = silhouettes.get(image)
  if (!mask) {
    const buffer = document.createElement('canvas')
    buffer.width = 193
    buffer.height = 295
    const ctx = buffer.getContext('2d')!
    ctx.drawImage(image, 0, 0, buffer.width, buffer.height)
    mask = ctx.getImageData(0, 0, buffer.width, buffer.height)
    silhouettes.set(image, mask)
  }
  const b = image.getBoundingClientRect()
  if (x < b.left || x >= b.right || y < b.top || y >= b.bottom) return false
  const col = Math.floor(((x - b.left) / b.width) * mask.width)
  const row = Math.floor(((y - b.top) / b.height) * mask.height)
  return mask.data[(row * mask.width + col) * 4 + 3] > 48
}

type Actor = 'wanda' | 'strange'
function Figure({
  name,
  active,
  still,
  select,
  toggle,
}: {
  name: Actor
  active: boolean
  still: boolean
  select: (value: Actor | null) => void
  toggle: (value: boolean) => void
}) {
  const root = useRef<HTMLDivElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  const pointer = useRef({ x: -1, y: -1 })
  const wanda = name === 'wanda'
  const src = '/art/contact/'
  useEffect(() => {
    if (wanda && !still) return dissolve(root.current!)
  }, [still, wanda])
  useEffect(() => {
    if (!wanda) return
    const actor = root.current!
    const image = actor.querySelectorAll('img')[1]
    function invalidate() {
      silhouettes.delete(image)
      const { x, y } = pointer.current
      if (x >= 0 && !onWanda(actor, x, y)) leave()
      pointer.current = { x: -1, y: -1 }
    }
    const stop = watchGeometry([actor, actor.parentElement!], invalidate)
    function move(e: PointerEvent) {
      if (e.pointerType !== 'mouse') return
      const { clientX: x, clientY: y } = e
      if (x === pointer.current.x && y === pointer.current.y) return
      pointer.current = { x, y }
      if (onWanda(actor, x, y)) select('wanda')
      else if (!trigger.current?.matches(':focus-visible')) select(null)
    }
    function leave() {
      if (!trigger.current?.matches(':focus-visible')) select(null)
    }
    image.addEventListener('load', invalidate)
    window.addEventListener('pointermove', move, true)
    document.documentElement.addEventListener('pointerleave', leave)
    return () => {
      stop()
      image.removeEventListener('load', invalidate)
      window.removeEventListener('pointermove', move, true)
      document.documentElement.removeEventListener('pointerleave', leave)
    }
  }, [wanda, select])
  const layers = (
    <>
      {[wanda ? 'circles-crimson' : 'circles-orange', name].map((asset, i) => (
        <picture key={asset} className={i ? css.art + ' scene-photo' : css.circle}>
          <source media="(max-width: 700px)" srcSet={src + asset + '-mobile.png'} />
          <img decoding="async" src={src + asset + '.png'} alt="" />
        </picture>
      ))}
      <span className={css.sigil} />
      <span data-palm="" className={css.palm}>{wanda && <i className="hotspot-pulse" aria-hidden="true" />}</span>
      <span className={css.mist} />
      <span className="figure-haze" aria-hidden="true" />
      <canvas aria-hidden="true" />
    </>
  )
  if (!wanda)
    return (
      <div className={css.actor} data-name="strange">
        <div className={css.figure} aria-hidden="true">
          {layers}
        </div>
        <FoldTrigger active={active} setActive={toggle} />
      </div>
    )
  return (
    <div
      className={css.actor}
      data-name={name}
      data-active={wanda && active}
      ref={root}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) select(null)
      }}
      onKeyDown={(e) => {
        if (e.key === 'Escape') {
          trigger.current?.focus()
          select(null)
        }
      }}
    >
      <button
        ref={trigger}
        className={css.figure}
        type="button"
        aria-label="Wanda contact links"
        aria-pressed={active}
        onFocus={(e) => {
          if (e.target.matches(':focus-visible')) select(name)
        }}
        onClick={(e) => {
          if (e.detail && !onWanda(root.current!, e.clientX, e.clientY)) return
          select(e.detail && active ? null : name)
        }}
      >
        {layers}
      </button>
    </div>
  )
}

export function Contact() {
  const [active, select] = useState<Actor | null>(null)
  const [folding, setFolding] = useState(false)
  const [near, setNear] = useState(false)
  const root = useRef<HTMLElement>(null)
  const lite = quality((s) => s.lite)
  const tier = quality((s) => s.tier)
  const reduced = useEngine((s) => s.reducedMotion)
  useEffect(sampleFrames, [])
  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => {
      setNear(entry.isIntersecting)
      if (!entry.isIntersecting) {
        select(null)
        setFolding(false)
      }
    })
    observer.observe(root.current!)
    return () => observer.disconnect()
  }, [])
  const still = lite || reduced || tier === 'low'
  return (
    <footer
      className={css.contact}
      ref={root}
      data-stage="contact"
      data-still={still}
      data-near={near}
      data-fold={folding}
      aria-label="Contact"
    >
      <h2>
        <span data-fold-ignore="">Get in touch</span>
      </h2>
      <RealityFold active={folding} cancel={() => setFolding(false)} />
      <div className={css.field}>
        <div className={css.scene}>
          {(['wanda', 'strange'] as const).map((name) => (
            <Figure
              key={name}
              name={name}
              active={name === 'strange' ? folding : active === name}
              toggle={setFolding}
              still={still || !near}
              select={select}
            />
          ))}
          <span className={css.flare} aria-hidden="true" />
        </div>
        <ContactRings
          near={near}
          charged={active === 'wanda'}
          lite={lite || tier === 'low'}
          reduced={reduced}
        />{' '}
      </div>
    </footer>
  )
}
