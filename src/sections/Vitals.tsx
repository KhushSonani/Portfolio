import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import {
  profile,
  verifiedOn,
  vitals as copy,
  sources,
  type Source,
  type Stats,
} from '../data/profile'
import { resolveStats, type Snapshot } from '../data/stats'
import { useEngine } from '../engine/store'
import css from './Vitals.module.css'

type CardId = Source | 'linkedin'
const labels = copy.labels
const icons = {
  github:
    'M8 7v18M8 19C8 13 23 19 23 9 M5 5a3 3 0 1 0 6 0a3 3 0 1 0-6 0 M20 6a3 3 0 1 0 6 0a3 3 0 1 0-6 0 M5 27a3 3 0 1 0 6 0a3 3 0 1 0-6 0',
  leetcode: 'M22 3 7 18q-3 3 0 6l4 4q4 4 9 0l3-3M12 13q5-5 10 0l2 2M15 20h13',
  codeforces: 'M4 27V14h5v13zM14 27V4h5v23zM24 27V9h5v18z',
  codechef:
    'M8 19C-2 17 3 5 10 9C11 1 21 1 22 9C30 5 34 18 24 19V27H8ZM8 23H24M14 18l-1-5M18 18l1-5',
  geeksforgeeks: 'M15 16a7 7 0 1 1-2-5M17 16a7 7 0 1 0 2-5M7 16h18',
  linkedin: 'M6 13v14M6 6v1M14 13v14M14 18c1-8 12-8 12 0v9',
}
async function json(url: string) {
  try {
    const r = await fetch(url, { signal: AbortSignal.timeout(12000), cache: 'no-cache' })
    if (r.ok) return await r.json()
  } catch {
    /* keep the dated baseline */
  }
}
function useStats() {
  const [snapshot, save] = useState<Snapshot>({})
  const [live, set] = useState<Partial<Record<Source, unknown>>>({})
  useEffect(() => {
    let active = true
    function load() {
      void json('/stats.json').then((s) => {
        if (active && s?.data) save(s)
      })
      for (const id of sources)
        void json('/api/stats/' + id).then((value) => {
          if (active) set((old) => ({ ...old, [id]: value }))
        })
    }
    const initial = setTimeout(load, 0)
    const timer = setInterval(load, 3600000)
    return () => {
      active = false
      clearTimeout(initial)
      clearInterval(timer)
    }
  }, [])
  return <K extends Source>(id: K) => resolveStats(id, live[id], snapshot)
}

function Card({
  id,
  date,
  children,
  version,
}: {
  id: CardId
  date?: string
  children: ReactNode
  version?: string
}) {
  const node = useRef<HTMLElement>(null)
  const [visible, show] = useState(false)
  const reduced = useEngine((s) => s.reducedMotion)
  const previous = useRef(version)
  const entry = copy[id]
  useEffect(() => {
    const observer = new IntersectionObserver(([hit]) => show(hit.isIntersecting), {
      threshold: 0.08,
    })
    observer.observe(node.current!)
    return () => observer.disconnect()
  }, [])
  function pulse() {
    const wave = node.current!.querySelector('i')!
    wave.getAnimations().forEach((a) => a.cancel())
    if (!reduced)
      wave.animate(
        [
          { opacity: 0.74, transform: 'scale(0)' },
          { opacity: 0, transform: 'scale(1)' },
        ],
        { duration: 760, easing: 'ease-out' },
      )
  }
  useEffect(() => {
    const card = node.current!
    if (!visible || reduced) {
      previous.current = version
      card
        .querySelectorAll('em, i, dd')
        .forEach((el) => el.getAnimations().forEach((a) => a.cancel()))
      return
    }
    const changed = previous.current !== version
    previous.current = version
    const nums = Array.from(card.querySelectorAll<HTMLElement>('[data-number]'))
    const sweep = card.querySelector('em')!
    sweep.animate([{ transform: 'translateX(-120%)' }, { transform: 'translateX(120%)' }], {
      duration: changed ? 660 : 1050,
    })
    if (changed) return () => sweep.getAnimations().forEach((a) => a.cancel())
    const start = performance.now()
    let frame = 0,
      milestone = 0
    function tick(now: number) {
      const t = Math.min(1, Math.max(0, (now - start) / 950))
      for (const n of nums) {
        const value = Number(n.dataset.number)
        n.textContent = t === 1 ? n.dataset.number! : String(Math.round(value * (1 - (1 - t) ** 3)))
      }
      if (Math.floor(t * 3) > milestone) {
        milestone++
        for (const n of nums) n.animate([{ opacity: 0.62 }, { opacity: 1 }], { duration: 180 })
      }
      if (t < 1) frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => {
      cancelAnimationFrame(frame)
      for (const n of nums) n.textContent = n.dataset.number!
      sweep.getAnimations().forEach((a) => a.cancel())
    }
  }, [visible, version, reduced])
  function aim(x: number, y: number) {
    const el = node.current!,
      r = el.getBoundingClientRect()
    const u = (x - r.left) / r.width,
      v = (y - r.top) / r.height
    el.style.setProperty('--x', u * 100 + '%')
    el.style.setProperty('--y', v * 100 + '%')
    el.style.setProperty('--rx', (0.5 - v) * 7 + 'deg')
    el.style.setProperty('--ry', (u - 0.5) * 7 + 'deg')
  }
  return (
    <article
      ref={node}
      className={css.card}
      data-id={id}
      data-visible={visible}
      onPointerMove={(e) => {
        if (visible && !reduced && e.pointerType === 'mouse') aim(e.clientX, e.clientY)
      }}
      onPointerEnter={(e) => {
        if (e.pointerType === 'mouse') {
          aim(e.clientX, e.clientY)
          pulse()
        }
      }}
      onPointerDown={(e) => {
        aim(e.clientX, e.clientY)
        pulse()
      }}
      onFocus={(e) => {
        if (e.target.matches(':focus-visible')) {
          const r = node.current!.getBoundingClientRect()
          aim(r.left + r.width * 0.48, r.top + r.height * 0.85)
          pulse()
        }
      }}
    >
      <span className={css.charge} aria-hidden="true" />
      <svg className={css.bolt} viewBox="0 0 44 100" aria-hidden="true">
        <path d="M13 1 22 22 14 20 34 50 20 44 30 63 18 58 13 99" />
      </svg>
      <div className={css.surface}>
        <svg className={css.runes} viewBox="0 0 105 10" aria-hidden="true">
          <path d="M0 5h25l5-4 5 4-5 4-5-4m14-4v8l5-4-5-4M49 5l4-4 4 4-4 4zM66 1v8l-5-4zM70 5l5-4 5 4-5 4zM80 5h25" />
        </svg>
        <i />
        <em />
        <header>
          <svg viewBox="0 0 32 32" aria-hidden="true">
            <path d={icons[id]} />
          </svg>
          <div>
            <h3>{entry.title}</h3>
            <small>@{profile.handles[id]}</small>
          </div>
          {id === 'leetcode' && <b className={css.guard}>{copy.leetcode.badge}</b>}
        </header>
        {children}
        <div className={css.highlights}>
          {entry.highlights.map((v) => (
            <p key={v}>{v}</p>
          ))}
        </div>
        <footer>
          <a
            href={entry.url}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={copy.cta + ' · ' + entry.title}
          >
            {copy.cta} ↗
          </a>
          {date && (
            <small>
              {labels.asOf} {date}
            </small>
          )}
        </footer>
      </div>
    </article>
  )
}
function metrics(data: Record<string, number | string>) {
  return (
    <dl className={css.metrics}>
      {Object.entries(data).map(([name, value]) => (
        <div key={name}>
          <dt>{labels[name as keyof typeof labels]}</dt>
          <dd data-number={typeof value === 'number' ? value : undefined}>{value}</dd>
        </div>
      ))}
    </dl>
  )
}
function rating(
  { rating, maxRating }: Stats['codechef'] | Stats['codeforces'] | Stats['leetcode'],
  history: number[],
  date?: string,
) {
  // CodeChef publishes only current and peak through our live contract.
  // Extend the dated series only with observed values.
  if (date && maxRating > Math.max(...history)) history = [...history, maxRating]
  if (date && history.at(-1) !== rating) history = [...history, rating]
  const high = Math.max(...history),
    low = Math.min(...history)
  const pts = history.map((n, i) => [
    5 + (290 * i) / Math.max(1, history.length - 1),
    58 - (50 * (n - low)) / Math.max(1, high - low),
  ])
  const [x, y] = pts[history.indexOf(high)]
  return (
    <>
      <div className={css.ratings}>
        {metrics({ rating, maxRating })}
        <div
          className={css.ring}
          style={
            { '--ratio': Math.min(1, rating / Math.max(1, maxRating)) * 100 + '%' } as CSSProperties
          }
        >
          {Math.round((rating / Math.max(1, maxRating)) * 100)}%
        </div>
        {rating === maxRating && <b>{copy.peak}</b>}
      </div>
      <svg
        viewBox="0 0 300 66"
        className={css.chart}
        role="img"
        aria-label={labels.history + ' · ' + labels.maxRating + ' ' + high}
      >
        <polyline points={pts.map((p) => p.join(',')).join(' ')} />
        <circle cx={x} cy={y} r="3.5" />
      </svg>
      {date && (
        <small>
          {labels.history} · {labels.asOf} {date}
        </small>
      )}
    </>
  )
}

export function Vitals() {
  const get = useStats()
  function card<K extends Source>(id: K, render: (v: Stats[K]) => ReactNode) {
    const { values, date } = get(id)
    return (
      <Card id={id} date={date} version={JSON.stringify(values)}>
        {render(values)}
      </Card>
    )
  }
  return (
    <section className={css.section} data-stage="vitals" aria-labelledby="vitals">
      <div className={css.heading}>
        <h2 id="vitals">{copy.title}</h2>
        <a href={copy.codolioUrl} target="_blank" rel="noopener noreferrer">
          {copy.codolio} ↗
        </a>
      </div>
      <div className={css.grid}>
        {card('github', (v) => (
          <>
            <p>{copy.github.bio}</p>
            {metrics({
              publicRepos: v.publicRepos,
              followers: v.followers,
              contributions: v.contributions,
              streak: v.streak,
            })}
            <div className={css.map} aria-hidden="true">
              {v.heatmap.map((n, i) => (
                <span key={i} style={{ opacity: n ? Math.min(1, 0.42 + 0.14 * n) : 0.11 }} />
              ))}
            </div>
            <small>{v.languages.join(' · ')}</small>
            <p>
              {labels.latest} · {v.latest.name} · {v.latest.date}
            </p>
          </>
        ))}
        {card('leetcode', (v) => (
          <>
            {rating(v, v.history)}
            {metrics({
              globalRank: v.globalRank,
              topPercent: v.topPercent + '%',
              contests: v.contests,
            })}
            {metrics({ solved: v.solved, easy: v.easy, medium: v.medium, hard: v.hard })}
          </>
        ))}
        {card('codeforces', (v) => (
          <>
            {rating(v, v.history)}
            {metrics({ rank: v.rank, maxRank: v.maxRank, contests: v.contests })}
          </>
        ))}
        {card('codechef', (v) => (
          <>
            {rating(v, copy.codechef.history, verifiedOn)}
            {metrics({
              stars: '★'.repeat(Math.min(7, v.stars)),
              globalRank: v.globalRank,
              countryRank: v.countryRank,
            })}
          </>
        ))}
        {card('geeksforgeeks', (v) => (
          <>
            <div className={css.score}>{metrics({ score: v.score })}</div>
            {metrics({ solved: v.solved, instituteRank: v.instituteRank, streak: v.streak })}
          </>
        ))}
        <Card id="linkedin">
          <h4>{copy.linkedin.headline}</h4>
        </Card>
      </div>
    </section>
  )
}
