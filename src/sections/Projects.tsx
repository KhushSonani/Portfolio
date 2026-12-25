import { drawPortal, sparkSettings } from '../fx/portal'
import { token } from '../fx/types'
import { paintEnergy } from '../theme/paintEnergy'
import { quality } from '../engine/quality'
import { memo, useEffect, useRef, useState } from 'react'
import { projects } from '../data/projects'
import { useEngine } from '../engine/store'
import css from './Projects.module.css'

const stops = ['Requested', 'Accepted', 'Arriving', 'Started', 'Completed']
const pipeline = [
  'Extension',
  'FastAPI',
  'Transcript + cache',
  '500 chars · overlap',
  'FAISS · MiniLM',
  'MMR retriever',
  'Groq · Llama-3.3-70B',
  'SSE stream',
  'Citations',
]
const answer =
  'Each chunk shares text with its neighbour. That keeps a thought intact when it spans two chunks.'
const chapters = [
  { time: '01:24', label: 'Chunk boundaries', progress: 28 },
  { time: '03:42', label: 'Shared context', progress: 74 },
]

function City({ id }: { id: string }) {
  return (
    <svg
      className={css.city}
      viewBox="0 0 240 280"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
    >
      <defs>
        <pattern
          id={id}
          patternUnits="userSpaceOnUse"
          width="58"
          height="48"
          patternTransform="rotate(-22)"
        >
          <path
            d="M0 0H58V48H0Z M0 32H58M20 32V48M37 0V32"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.7"
            opacity=".24"
          />
          <rect x="3" y="4" width="30" height="25" rx="3" fill="currentColor" opacity=".075" />
        </pattern>
      </defs>
      <rect width="240" height="280" fill={'url(#' + id + ')'} />
      <path
        d="M-5 60Q90 68 101 110T240 191M180 0Q150 90 192 152T185 280"
        fill="none"
        stroke="currentColor"
        strokeWidth="7"
        opacity=".19"
      />
      <path className={css.route} d="M44 224L93 204 74 157 133 133 113 84 188 54" />
      <circle cx="44" cy="224" r="8" fill="currentColor" stroke="var(--light)" strokeWidth="3" />
      <path d="M188 58Q161 26 188 24Q215 26 188 58" fill="currentColor" />
      <circle cx="188" cy="36" r="5" fill="var(--bg)" />
    </svg>
  )
}

const Network = memo(function Network() {
  return (
    <svg
      viewBox="0 0 500 260"
      className={css.network}
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
    >
      {Array.from({ length: 17 }, (_, i) => (
        <path
          key={i}
          d={
            'M0 ' +
            (i * 13 + 28) +
            ' C140 ' +
            i * 14 +
            ' 164 130 278 ' +
            (128 + Math.cos(i) * 82) +
            ' L' +
            (355 + (i % 4) * 40) +
            ' ' +
            (14 + i * 14)
          }
          strokeDasharray={i % 2 ? '9 6 4 3' : '18 8 7 4'}
        />
      ))}
      {Array.from({ length: 24 }, (_, i) => {
        const x = 275 + Math.sin(i * 22.7) * 118,
          y = 130 + Math.cos(i * 3.8) * 108
        return (
          <g key={i}>
            <path
              d={
                'M' + x + ' ' + y + 'L' + (270 + Math.sin(i) * 110) + ' ' + (132 + Math.cos(i) * 80)
              }
            />
            <circle cx={x} cy={y} r={(i % 4) + 1.6} />
          </g>
        )
      })}
    </svg>
  )
})
function Flow({ ride, step }: { ride: boolean; step: number }) {
  const nodes = ride ? ['Rider app', 'Socket.IO', 'Express API', 'MongoDB'] : pipeline
  return (
    <div className={css.flow} data-ride={ride}>
      <ol>
        {nodes.map((n, i) => (
          <li key={n} data-lit={step % nodes.length === i}>
            {n}
          </li>
        ))}
      </ol>
      {ride && (
        <div className={css.branches}>
          <span>Google Maps</span>
          <span>Expo Push</span>
        </div>
      )}
    </div>
  )
}
function Ride({ step }: { step: number }) {
  const stage = step % stops.length
  return (
    <>
      <div className={css.phones}>
        {['Rider', 'Driver', 'Live tracking'].map((title, i) => (
          <div key={title} className={css.phone}>
            <strong>{title}</strong>
            <City id={'ride-map-' + i} />
            <div>
              {i === 0 ? (
                <>
                  <small>Riverfront → Station</small>
                  <b>₹186</b>Fare estimate
                </>
              ) : i === 1 ? (
                <>
                  <small>Incoming ride</small>
                  <b>2.4 km</b>
                  <span>Accept ride</span>
                </>
              ) : (
                <>
                  <small>Driver arriving</small>
                  <b>3 min</b>
                  <span>OTP · 4826</span>
                </>
              )}
            </div>
          </div>
        ))}
      </div>
      <div className={css.trip}>
        <svg viewBox="0 0 400 36" aria-hidden="true">
          <path d="M40 22H360" stroke="currentColor" strokeDasharray="4 4" />
          {stops.map((s, i) => (
            <circle
              key={s}
              cx={40 + i * 80}
              cy="22"
              r="4"
              fill={i <= stage ? 'currentColor' : 'var(--bg)'}
              stroke="currentColor"
            />
          ))}
          <g className={css.car} style={{ transform: 'translateX(' + (40 + stage * 80) + 'px)' }}>
            <path d="M-16 24V14L-11 12 -6 5H6L12 12 17 15V24Z" fill="var(--accent-b)" />
            <path d="M-7 12L-4 8H4L8 12Z" fill="var(--bg)" />
            <circle cx="-9" cy="24" r="4" />
            <circle cx="10" cy="24" r="4" />
          </g>
        </svg>
        <div>
          {stops.map((s, i) => (
            <span key={s} data-lit={stage === i}>
              {s}
            </span>
          ))}
        </div>
      </div>
      <Flow ride step={step} />
    </>
  )
}

function Rag({ step, playing }: { step: number; playing: boolean }) {
  const [selected, seek] = useState(0)
  const chapter = chapters[selected]
  return (
    <>
      <div className={css.player}>
        <Network />
        <div className={css.videoTitle}>
          0{selected + 1} / 02
          <br />
          <strong>{chapter.label}</strong>
        </div>
        <div className={css.controls}>
          <span>▶</span>
          <div>
            <div style={{ width: chapter.progress + '%' }} />
          </div>
          {chapter.time} / 05:00
        </div>
        <div className={css.popup}>
          <strong>Transcript Q&amp;A</strong>
          <p>Why overlap chunks?</p>
          <div role="group" aria-label={answer}>
            <span aria-hidden="true">
              {playing
                ? answer.slice(0, Math.min(answer.length, Math.floor((step % 135) * 1.65) + 1))
                : answer}
            </span>
          </div>
          {chapters.map(({ time }, i) => (
            <button
              key={time}
              aria-pressed={i === selected}
              aria-label={'Seek preview to ' + time}
              onClick={() => seek(i)}
            >
              {time}
            </button>
          ))}
        </div>
      </div>
      <Flow ride={false} step={Math.floor(step / 15)} />
    </>
  )
}

const Portal = memo(function Portal({visible, reduced}: {visible:boolean; reduced:boolean}) {
  const ref = useRef<HTMLCanvasElement>(null)
  const lite = quality(s => s.lite || s.tier === 'low')
  useEffect(() => {
    if (!visible) return
    const canvas = ref.current!, ctx = canvas.getContext('2d')!
    const orange = token('orange'), white = token('light')
    let frame = 0, radius = 1, count = 0
    const resize = () => {
      const side = canvas.clientWidth
      canvas.width = canvas.height = Math.round(side * Math.min(devicePixelRatio, lite ? 1 : 1.5))
      radius = side * 0.42 / 1.5
      ctx.setTransform(canvas.width / side,0,0,canvas.width / side,0,0)
      count = Math.round((side < 800 ? sparkSettings.projectMobile : sparkSettings.projectDesktop) * (lite ? sparkSettings.weakScale : 1))
    }
    const observer = new ResizeObserver(resize)
    observer.observe(canvas)
    resize()
    function render(now:number) {
      const mid = canvas.clientWidth / 2
      ctx.clearRect(0,0,mid*2,mid*2)
      const tint = paintEnergy(ctx, orange)
      ctx.globalCompositeOperation = 'lighter'
      drawPortal({
        add(x,y,w,_h,_color,alpha) {
          if (!alpha) return
          ctx.globalAlpha = alpha
          ctx.fillStyle = tint
          ctx.beginPath()
          ctx.arc(mid+x*radius,mid+y*radius,w*radius/2,0,Math.PI*2)
          ctx.fill()
        },
        line(x,y,u,v,width,c,alpha) {
          ctx.strokeStyle = c === white ? white : tint
          ctx.beginPath()
          ctx.moveTo(mid+x*radius,mid+y*radius)
          ctx.lineTo(mid+u*radius,mid+v*radius)
          ctx.lineWidth = width*radius*3
          ctx.globalAlpha = alpha*0.19
          ctx.stroke()
          ctx.lineWidth = Math.max(0.55,width*radius)
          ctx.globalAlpha = alpha
          ctx.stroke()
        }
      },now * 0.001 * (reduced ? sparkSettings.driftRate : 1),count,orange,white,1,true)
      frame = requestAnimationFrame(render)
    }
    frame = requestAnimationFrame(render)
    return () => { observer.disconnect(); cancelAnimationFrame(frame) }
  },[visible,reduced,lite])
  return <div className={css.portal} aria-hidden="true"><canvas ref={ref}/></div>
})
function Project({ index }: { index: number }) {
  const project = projects[index],
    ride = index === 0
  const frame = useRef<HTMLDivElement>(null),
    video = useRef<HTMLVideoElement>(null)
  const [visible, setVisible] = useState(false),
    [step, setStep] = useState(0)
  const reduced = useEngine((s) => s.reducedMotion)
  const playing = visible && !reduced
  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting), {
      threshold: 0.12,
    })
    observer.observe(frame.current!)
    return () => observer.disconnect()
  }, [])
  useEffect(() => {
    if (!playing) {
      video.current?.pause()
      return
    }
    if (project.screenshot) {
      void video.current?.play().catch(() => {})
      return
    }
    const timer = setInterval(() => setStep((s) => s + 1), ride ? 1550 : 65)
    return () => clearInterval(timer)
  }, [playing, ride, project.screenshot])
  return (
    <section
      data-stage={ride ? 'ridesync' : 'youtube-rag'}
      aria-labelledby={'project-' + index}
      className={css.stage}
      data-ride={ride}
    >
      <div className={css.atmosphere}>{ride ? <City id="street-grid" /> : <Network />}</div>
      <div className={css.inner}>
        <div className={css.copy}>
          <div className={css.number}>Project 0{index + 1} / 02</div>
          <h2 id={'project-' + index}>{project.name}</h2>
          <p>{project.summary}</p>
          <ul>
            {project.highlights.map((v) => (
              <li key={v}>{v}</li>
            ))}
          </ul>
          <div className={css.tags}>
            {project.stack.map((v) => (
              <span key={v}>{v}</span>
            ))}
          </div>
          <div className={css.actions}>
            <a href={project.demoUrl} target="_blank" rel="noopener noreferrer">
              Live Demo ↗
            </a>
            <a href={project.repoUrl} target="_blank" rel="noopener noreferrer">
              GitHub ↗
            </a>
          </div>
        </div>
        <div className={css.frame} ref={frame} data-visible={visible}>
          <Portal visible={visible} reduced={reduced} />
          <div className={css.preview}>
            {project.screenshot ? (
              /\.(mp4|webm|mov)(\?|$)/i.test(project.screenshot) ? (
                <video ref={video} muted loop playsInline controls src={project.screenshot} />
              ) : (
                <img src={project.screenshot} alt={project.name + ' preview'} />
              )
            ) : ride ? (
              <Ride step={step} />
            ) : (
              <Rag step={step} playing={playing} />
            )}
          </div>
        </div>
      </div>
    </section>
  )
}
export function Projects() {
  return (
    <>
      {projects.map((p, index) => (
        <Project key={p.name} index={index} />
      ))}
    </>
  )
}
