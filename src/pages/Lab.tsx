import { useEffect, useRef, useState } from 'react'
import { useEngine } from '../engine/store'
import { effects, modes, type Options } from '../fx/types'
import { convert } from '../theme/convert'
import type { mountLab } from '../lab/runtime'
import css from './Lab.module.css'

const defaults: Options = {
  effect: 'Ten Rings',
  mode: 'Orbit',
  source: 'Strange',
  speed: 1,
  size: 1,
  glow: 1,
  lite: false,
  paused: false,
}
const hints = {
  'Ten Rings': 'Choose a motion. Tap the stage to aim Launch or Chain.',
  Smoke: 'Move or swipe through the silhouette to part the smoke.',
  'Cursor trail': 'Move the pointer or drag a finger across the stage.',
  Sigils: 'Tap the stage to place the centre of the runes.',
  Portal: 'Replay to open the portal and reveal the courtyard.',
  'Hex bolt': 'Tap anywhere on the stage to aim the bolt.',
}

export default function Lab() {
  const [options, set] = useState(defaults)
  const [failed, fail] = useState(false)
  const stage = useRef<HTMLDivElement>(null),
    reveal = useRef<HTMLDivElement>(null),
    fps = useRef<HTMLOutputElement>(null)
  const runtime = useRef<ReturnType<typeof mountLab>>()
  const theme = useEngine((s) => s.theme)
  const reduced = useEngine((s) => s.reducedMotion)
  const current = useRef(options)
  useEffect(() => {
    current.current = options
    runtime.current?.configure(options)
  }, [options])
  useEffect(() => {
    let active = true
    const canvas = document.querySelector('canvas.scene')!
    const lost = () => {
      runtime.current?.dispose()
      runtime.current = undefined
      fail(true)
    }
    canvas.addEventListener('webglcontextlost', lost)
    import('../lab/runtime')
      .then(({ mountLab }) => {
        if (active)
          runtime.current = mountLab(stage.current!, reveal.current!, fps.current!, current.current)
      })
      .catch(() => {
        if (active) fail(true)
      })
    return () => {
      active = false
      canvas.removeEventListener('webglcontextlost', lost)
      runtime.current?.dispose()
      runtime.current = undefined
    }
  }, [])
  function change(patch: Partial<Options>) {
    set((prev) => ({ ...prev, ...patch }))
  }
  const { effect, mode, source } = options
  return (
    <main className={css.lab} data-stage="lab">
      <header>
        <h1>FX Lab</h1>
        <button
          onClick={(e) => {
            const r = e.currentTarget.getBoundingClientRect()
            void convert({
              x: e.detail ? e.clientX : r.left + r.width / 2,
              y: e.detail ? e.clientY : r.top + r.height / 2,
            })
          }}
        >
          {theme === 'green' ? 'Switch to Sanctum' : 'Switch to green'}
        </button>
      </header>
      <div className={css.layout}>
        <section className={css.preview}>
          <div className={css.bar}>
            <h2>
              {effect}
              {effect === 'Ten Rings' ? ' · ' + mode : ''}
            </h2>
            <output ref={fps}>Loading</output>
          </div>
          <div
            className={css.stage}
            ref={stage}
            tabIndex={0}
            role="group"
            aria-label="Effect preview. Arrow keys move the pointer. Press Enter to activate."
            aria-describedby="hint"
          >
            <div className={css.reveal} ref={reveal} hidden />
            {failed && <p>WebGL unavailable. Reload with hardware acceleration enabled.</p>}
          </div>
          <p id="hint">
            {reduced ? 'Reduced motion is on. Showing a static preview.' : hints[effect]}
          </p>
        </section>
        <aside>
          <fieldset>
            <legend>Effects</legend>
            {effects.map((item) => (
              <button
                key={item}
                aria-pressed={effect === item}
                onClick={() => {
                  if (effect === item) runtime.current?.restart()
                  change({
                    effect: item,
                    paused: false,
                    source:
                      item === 'Ten Rings'
                        ? source
                        : item === 'Hex bolt' || item === 'Smoke'
                          ? 'Wanda'
                          : 'Strange',
                  })
                }}
              >
                {item}
              </button>
            ))}
          </fieldset>
          {effect === 'Ten Rings' && (
            <fieldset>
              <legend>Motion</legend>
              {modes.map((item) => (
                <button
                  key={item}
                  aria-pressed={mode === item}
                  onClick={() => {
                    if (mode === item) runtime.current?.restart()
                    change({ mode: item, paused: false })
                  }}
                >
                  {item}
                </button>
              ))}
            </fieldset>
          )}
          {effect !== 'Cursor trail' && (
            <fieldset>
              <legend>Summoner</legend>
              {(['Strange', 'Wanda', 'Both'] as const).map((item) =>
                item === 'Both' && effect !== 'Ten Rings' ? null : (
                  <button
                    key={item}
                    aria-pressed={source === item}
                    onClick={() => change({ source: item })}
                  >
                    {item}
                  </button>
                ),
              )}
            </fieldset>
          )}
          {(['speed', 'size', 'glow'] as const).map((key) => (
            <label key={key}>
              {key}
              <input
                type="range"
                min={key === 'size' ? 0.5 : key === 'speed' ? 0.25 : 0}
                max={key === 'size' ? 1.35 : 2}
                step=".05"
                value={options[key]}
                onChange={(e) => change({ [key]: e.target.valueAsNumber })}
              />
              <span>{Math.round(options[key] * 100)}%</span>
            </label>
          ))}
          <div className={css.actions}>
            <button
              onClick={() => {
                change({ paused: false })
                runtime.current?.restart()
              }}
            >
              Replay
            </button>
            <button disabled={reduced} onClick={() => change({ paused: !options.paused })}>
              {options.paused ? 'Resume' : 'Pause'}
            </button>
          </div>
        </aside>
      </div>
    </main>
  )
}
