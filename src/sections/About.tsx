import { watchGeometry } from '../engine/geometry'
import { useLayoutEffect, useEffect, useRef, useState, type CSSProperties } from 'react'
import { profile, thoughts } from '../data/profile'
import { useEngine } from '../engine/store'
import { quality } from '../engine/quality'
import { cue, visionSound } from '../engine/audio'
import { vision as c } from './visionConfig'
import css from './About.module.css'

const style = {
  '--mist': 'var(--' + c.tokens.smoke + ')',
  '--magic': 'var(--' + c.tokens.energy + ')',
  '--bloom': c.glow + 'px',
  '--sweep-time': c.sweepMs + 'ms',
  '--flare': c.flareMs + 'ms',
  '--restore': c.restoreMs + 'ms',
  '--fade': c.fadeMs + 'ms',
  '--stone-x': c.stone[0] * 100 + '%',
  '--stone-y': c.stone[1] * 100 + '%',
  '--art': 'url(' + c.desktop + ')',
  '--small-art': 'url(' + c.mobile + ')',
} as CSSProperties
const glyphs = ['✧', '♢', '✶', '✦', '⊹', '◈', '✴']

export function About() {
  const [open, setOpen] = useState(false),
    [selected, select] = useState<number | null>(null)
  const section = useRef<HTMLElement>(null),
    frame = useRef<HTMLDivElement>(null),
    art = useRef<HTMLDivElement>(null),
    dialog = useRef<HTMLDialogElement>(null)
  const hover = useRef(-1)
  const orbitClock = useRef(0)
  const progress = useRef(thoughts.map(() => 0))
  const reduced = useEngine((s) => s.reducedMotion),
    lite = quality((s) => s.lite)
  const source = useRef<HTMLButtonElement | null>(null),
    closing = useRef(false)
  function animateCard(back: boolean) {
    const el = dialog.current!,
      orb = source.current!.querySelector('b')!.getBoundingClientRect()
    const from = getComputedStyle(el)
    const current = {
      transform: from.transform,
      opacity: from.opacity,
      borderRadius: from.borderRadius,
    }
    el.getAnimations().forEach((a) => a.cancel())
    const box = el.getBoundingClientRect()
    const dx = orb.x + orb.width / 2 - box.x - box.width / 2,
      dy = orb.y + orb.height / 2 - box.y - box.height / 2
    const mini = reduced
      ? { opacity: 0 }
      : innerWidth < 640
        ? { transform: 'translateY(105%)', opacity: 0.3 }
        : {
            transform:
              'translate(' +
              dx +
              'px,' +
              dy +
              'px) scale(' +
              orb.width / box.width +
              ',' +
              orb.height / box.height +
              ')',
            borderRadius: '50%',
            background: 'var(--magic)',
            opacity: 0.98,
          }
    const duration = reduced ? c.cardFadeMs : back ? c.cardCloseMs : c.cardOpenMs
    return el.animate(
      back
        ? [current, mini]
        : [mini, { transform: 'translate(0,0) scale(1)', opacity: 1, borderRadius: '14px' }],
      { duration, easing: back ? 'ease-in' : 'ease-out', fill: 'both' },
    )
  }
  function dismiss(after?: () => void) {
    const el = dialog.current
    if (!el?.open || closing.current) return
    closing.current = true
    el.dataset.closing = 'true'
    animateCard(true).onfinish = () => {
      el.close()
      select(null)
      closing.current = false
      after?.()
    }
  }
  const fact = selected === null ? null : thoughts[selected]
  function trigger() {
    setOpen((v) => !v)
    select(null)
  }
  useEffect(() => {
    const observer = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) {
        setOpen(false)
        dismiss()
      }
    })
    observer.observe(section.current!)
    return () => observer.disconnect()
  }, [])
  useLayoutEffect(() => {
    if (!fact || !dialog.current) return
    const el = dialog.current
    el.dataset.closing = 'false'
    el.showModal()
    animateCard(false)
    cue('orb-chime', selected ?? 0)
  }, [fact])
  useLayoutEffect(() => {
    const figure = frame.current!
    const initial = progress.current.slice()
    if (!open && !initial.some(Boolean)) return
    const audio = open ? visionSound() : undefined
    const buttons = Array.from(frame.current!.querySelectorAll<HTMLButtonElement>('[data-thought]'))
    if (reduced) {
      audio?.chime(0)
      progress.current.fill(open ? 1 : 0)
      buttons.forEach(b => {
        b.removeAttribute('style')
        b.tabIndex = open ? 0 : -1
      })
      return () => audio?.stop()
    }
    figure.dataset.leaving = String(!open)
    const lag = buttons.map(() => 0)
    const start = performance.now()
    let last = start,
      elapsed = 0,
      clock = orbitClock.current,
      id = 0
    let positions: { x: number; y: number; rx: number; ry: number; startX: number; startY: number }
    function measure() {
      const f = frame.current!.getBoundingClientRect(),
        a = art.current!.getBoundingClientRect()
      const mobile = innerWidth < 640
      positions = {
        x: a.left - f.left + a.width * c.head[0],
        y: a.top - f.top + a.height * c.head[1],
        startX: a.left - f.left + a.width * c.stone[0],
        startY: a.top - f.top + a.height * c.stone[1],
        rx: Math.min(
          f.width * (mobile ? c.mobileRadiusX : c.radiusX),
          innerWidth * (mobile ? 0.5 : 0.24) - 42,
        ),
        ry: f.height * (mobile ? c.mobileRadiusY : c.radiusY),
      }
      frame.current!.style.setProperty('--origin-x', positions.startX + 'px')
      frame.current!.style.setProperty('--origin-y', positions.startY + 'px')
    }
    measure()
    const stop = watchGeometry([frame.current!, art.current!], measure)
    window.addEventListener('pointermove', measure)
    let emitted = 0
    const joinedAt = c.rippleDelayMs + (buttons.length - 1) * c.joinIntervalMs + c.flightMs
    const goneAt = (buttons.length - 1) * c.leaveIntervalMs + c.returnMs
    function draw(now: number) {
      // A delayed frame must not release several orbs at the same time.
      const dt = Math.min(now - last, open ? c.joinIntervalMs : c.leaveIntervalMs) / 1000
      last = now
      elapsed += dt * 1000
      const ease = Math.min(1, Math.max(0, (elapsed - joinedAt) / c.settleMs))
      const speed = open ? 1 + (c.joinSpeed - 1) * (1 - ease * ease * (3 - 2 * ease)) : c.leaveSpeed
      clock += dt * speed * (dialog.current?.open ? c.cardSlow : hover.current < 0 ? 1 : 0.34)
      orbitClock.current = clock
      const { x, y, rx, ry, startX, startY } = positions
      buttons.forEach((b, i) => {
        const delay = open ? c.rippleDelayMs + i * c.joinIntervalMs
          : (buttons.length - 1 - i) * c.leaveIntervalMs
        const u = Math.min(1, Math.max(0, (elapsed - delay) / (open ? c.flightMs : c.returnMs)))
        if (open && elapsed >= delay && i >= emitted) {
          audio?.chime(i)
          emitted = i + 1
        }
        const travel = open ? 1 - (1 - initial[i]) * (1 - u) ** 3 : initial[i] * (1 - u * u)
        progress.current[i] = travel
        b.tabIndex = open && travel > 0.55 ? 0 : -1
        // Bound the lag so a held orb never collides with its neighbour.
        lag[i] =
          hover.current === i
            ? Math.min(0.14, lag[i] + dt * c.speed * (0.34 - c.hoverSpeed))
            : lag[i] * Math.exp(-dt * 3)
        const angle =
          (i * 2 * Math.PI) / c.orbCount +
          clock * c.speed -
          lag[i] +
          (open ? 0 : u * u * c.spiralTurns * 2 * Math.PI)
        const depth = Math.sin(angle)
        const tx = x + rx * c.radii[i % c.radii.length] * Math.cos(angle),
          ty = y + ry * c.radii[i % c.radii.length] * depth
        b.style.transform =
          'translate3d(' +
          (startX + (tx - startX) * travel) +
          'px,' +
          (startY + (ty - startY) * travel - 24 * Math.sin(Math.PI * u)) +
          'px,0) translate(-50%,-50%) scale(' +
          (0.95 + 0.08 * depth) * (0.4 + 0.6 * travel) +
          ')'
        b.style.setProperty('--tail', Math.atan2(ry * Math.cos(angle), -rx * depth) + 'rad')
        b.style.pointerEvents = !open || travel < 0.55 ? 'none' : ''
        b.style.opacity = String(travel * (0.89 + depth * 0.11))
        b.style.zIndex = String(Math.round(depth * 5) + 7)
      })
      if (open || elapsed < goneAt) id = requestAnimationFrame(draw)
      else delete figure.dataset.leaving
    }
    draw(start)
    return () => {
      delete figure.dataset.leaving
      stop()
      window.removeEventListener('pointermove', measure)
      cancelAnimationFrame(id)
      audio?.stop()
      hover.current = -1
    }
  }, [open, reduced])
  return (
    <section
      ref={section}
      data-stage="about"
      className={css.section}
      aria-labelledby="about"
      style={style}
    >
      <div ref={frame} className={css.figure} data-open={open} data-lite={lite}>
        <div className={css.art} ref={art} data-vision="">
          <picture className="scene-photo">
            <source media="(max-width:700px),(pointer:coarse)" srcSet={c.mobile} />
            <img
              src={c.desktop}
              alt="Vision with the Mind Stone"
              draggable={false}
              loading="lazy"
            />
          </picture>
          <span className="figure-haze" aria-hidden="true" />
          <div className={css.phase}>
            <i />
          </div>
          <button
            className={css.trigger}
            type="button"
            aria-label="Touch the Mind Stone"
            aria-expanded={open}
            aria-controls="thoughts"
            onClick={trigger}
          >
            <span className={css.stone} /><i className="hotspot-pulse" aria-hidden="true" />
          </button>
        </div>
        <div id="thoughts" className={css.orbit} aria-hidden={!open}>
          {thoughts.map((item, i) => (
            <button
              key={item.title}
              type="button"
              data-thought=""
              className={css.orb}
              aria-label={item.title}
              aria-expanded={selected === i}
              tabIndex={open ? 0 : -1}
              onPointerEnter={() => (hover.current = i)}
              onPointerLeave={() => (hover.current = -1)}
              onFocus={() => (hover.current = i)}
              onBlur={() => (hover.current = -1)}
              onClick={(e) => {
                if (selected === i) dismiss()
                else {
                  source.current = e.currentTarget
                  select(i)
                }
              }}
            >
              <b aria-hidden="true">{glyphs[i % glyphs.length]}<i className="hotspot-pulse" /></b>
              <span>{item.label}</span>
            </button>
          ))}
        </div>
      </div>
      <div className={css.copy}>
        <span>About me</span>
        <h2 id="about">Khush Sonani</h2>
        <p>{profile.bio}</p>
        <p>{profile.experience}</p>
        <ul className={css.sr}>
          {thoughts.map((t) => (
            <li key={t.title}>
              {t.title}. {t.text}
            </li>
          ))}
        </ul>
      </div>
      <dialog
        ref={dialog}
        className={css.card}
        aria-labelledby="thought-heading"
        onCancel={(e) => {
          e.preventDefault()
          dismiss()
        }}
        onClick={(e) => {
          if (e.target === e.currentTarget) dismiss()
        }}
      >
        <svg className={css.trace} aria-hidden="true">
          <rect x="1%" y="1%" width="98%" height="98%" rx="11" pathLength="1" />
        </svg>
        <article>
          <button type="button" aria-label="Close thought" onClick={() => dismiss()}>
            ×
          </button>
          <h3 id="thought-heading">{fact?.title}</h3>
          <p>{fact?.text}</p>
          {fact?.stage && (
            <button
              type="button"
              onClick={() => {
                dismiss(() =>
                  document
                    .querySelector('[data-stage="' + fact.stage + '"]')
                    ?.scrollIntoView({ behavior: reduced ? 'instant' : 'smooth' }),
                )
              }}
            >
              View project ↓
            </button>
          )}
        </article>
      </dialog>
    </section>
  )
}
