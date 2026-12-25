import smokeMask from './wanda-power-mask.png'
import { waveMaterial } from '../theme/waveMaterial'
import * as T from 'three'
import { useEngine } from '../engine/store'
import { Rings } from '../fx/rings'
import { Particles, Smoke } from '../fx/particles'
import { Sigils, Trail, portal, bolt } from '../fx/spells'
import { environment, Finish } from '../fx/studio'
import { token, type Options } from '../fx/types'

export function mountLab(
  stage: HTMLElement,
  reveal: HTMLElement,
  fps: HTMLElement,
  initial: Options,
) {
  const canvas = document.querySelector<HTMLCanvasElement>('canvas.scene')!
  const renderer = new T.WebGLRenderer({ canvas, alpha: true, antialias: false })
  const scene = new T.Scene(),
    camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 10)
  camera.position.z = 4
  const mobile = matchMedia('(max-width: 700px), (pointer: coarse)')
  const rings = new Rings(mobile.matches),
    smoke = new Smoke(smokeMask),
    sparks = new Particles()
  const sigils = new Sigils(),
    trail = new Trail(),
    finish = new Finish()
  const env = environment()
  const rim = new T.DirectionalLight(token('orange'), 3.8)
  const fill = new T.DirectionalLight(token('light'), 2.4)
  rim.position.set(-2, 4, -1)
  fill.position.set(2, 1, 3)
  scene.add(rings.mesh, smoke.mesh, sparks.mesh, sigils, rim, fill)
  const cursor = new T.Vector2(9, 9),
    delta = new T.Vector2(),
    anchor = new T.Vector2()
  const target = new T.Vector2(0.4, 0.21),
    hot = new T.Color(token('light'))
  for (const layer of sigils.circles) waveMaterial(layer.material)
  waveMaterial(rings.material, true)
  waveMaterial(smoke.mesh.material)
  waveMaterial(sparks.mesh.material)
  const colors = [new T.Color(), new T.Color()],
    desired = colors.map((c) => c.clone())
  let options = initial,
    t = 0,
    time = 0,
    frame = 0,
    seen = true,
    last = 0,
    dirty = true
  let frames = 0,
    since = 0,
    tier = mobile.matches ? 1 : 2,
    measured = false
  let rect = stage.getBoundingClientRect()
  const unit = () => Math.min(rect.width, rect.height) * 0.48 * options.size
  function palette() {
    const a = new T.Color(token('orange')),
      b = new T.Color(token('crimson'))
    desired[0].copy(options.source === 'Wanda' ? b : a)
    desired[1].copy(options.source === 'Strange' ? a : b)
    if (options.effect === 'Cursor trail') {
      desired[0].copy(a)
      desired[1].copy(b)
    }
    dirty = true
  }
  palette()
  colors.forEach((c, i) => c.copy(desired[i]))
  function restart() {
    t = 0
    trail.points = []
    anchor.set(0, 0)
    rings.start(options.mode, target)
    dirty = true
  }
  function configure(next: Options) {
    const reset = options.mode !== next.mode || options.effect !== next.effect
    options = next
    if (reset) restart()
    palette()
  }
  const unsubscribe = useEngine.subscribe((state, prev) => {
    if (state.theme !== prev.theme || state.reducedMotion !== prev.reducedMotion) palette()
  })
  function point(x: number, y: number) {
    const next = new T.Vector2(
      (x - rect.left - rect.width / 2) / unit(),
      (rect.top + rect.height / 2 - y) / unit(),
    )
    if (cursor.length() < 3) delta.add(next.clone().sub(cursor)).clampLength(0, 0.35)
    cursor.copy(next)
    if (options.effect === 'Cursor trail') trail.push(cursor.x, cursor.y, time)
    dirty = true
  }
  function fire() {
    if (cursor.length() > 3) cursor.set(0.48, 0.16)
    const aim = cursor.clone().clampLength(0, 0.52)
    if (options.effect === 'Sigils') anchor.copy(aim)
    if (options.effect === 'Ten Rings') {
      if (['Launch', 'Chain'].includes(options.mode)) target.copy(aim)
      rings.start(options.mode, target)
    }
    if (options.effect === 'Hex bolt') target.copy(aim)
    t = 0
    dirty = true
  }
  function move(e: PointerEvent) {
    if (e.pointerType === 'mouse' || e.buttons) point(e.clientX, e.clientY)
  }
  function down(e: PointerEvent) {
    stage.setPointerCapture(e.pointerId)
    point(e.clientX, e.clientY)
    fire()
  }
  function leave() {
    cursor.set(9, 9)
  }
  function keys(e: KeyboardEvent) {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      fire()
      return
    }
    if (!e.key.startsWith('Arrow')) return
    e.preventDefault()
    if (cursor.length() > 3) cursor.set(0, 0)
    point(
      rect.left +
        rect.width / 2 +
        unit() * (cursor.x + (e.key === 'ArrowRight' ? 0.08 : e.key === 'ArrowLeft' ? -0.08 : 0)),
      rect.top +
        rect.height / 2 -
        unit() * (cursor.y + (e.key === 'ArrowUp' ? 0.08 : e.key === 'ArrowDown' ? -0.08 : 0)),
    )
    if (options.effect === 'Sigils') fire()
  }
  const events = new AbortController()
  const config = { signal: events.signal }
  stage.addEventListener('pointermove', move, config)
  stage.addEventListener('pointerdown', down, config)
  stage.addEventListener('pointerleave', leave, config)
  stage.addEventListener('keydown', keys, config)
  function resize() {
    rect = stage.getBoundingClientRect()
    renderer.setScissorTest(false)
    renderer.clear()
    dirty = true
  }
  const sizeObserver = new ResizeObserver(resize)
  sizeObserver.observe(stage)
  sizeObserver.observe(canvas)
  window.addEventListener('scroll', resize, { ...config, passive: true })
  const visibility = new IntersectionObserver(([entry]) => {
    seen = entry.isIntersecting
    dirty = true
  })
  visibility.observe(stage)
  document.addEventListener(
    'visibilitychange',
    () => {
      last = since = frames = 0
      dirty = true
    },
    config,
  )
  function render(now: number) {
    frame = requestAnimationFrame(render)
    const still = useEngine.getState().reducedMotion
    if (!seen || document.hidden || ((options.paused || still) && !dirty)) return
    const dt =
      still || options.paused ? 0 : Math.min(0.06, (now - (last || now)) / 1000) * options.speed
    last = now
    dirty = false
    if (!since) since = now
    frames++
    if (still || options.paused) fps.textContent = still ? 'Reduced motion' : 'Paused'
    else if (now - since >= 1000) {
      const rate = Math.round((frames * 1000) / (now - since))
      fps.textContent = rate + ' fps'
      if (!measured && rate < 47 && tier > 0) tier--
      else measured = true
      since = now
      frames = 0
    }
    t += dt
    time += dt
    const lite = options.lite || tier === 0
    const { effect, glow } = options
    colors.forEach((c, i) => c.lerp(desired[i], dt ? 1 - Math.exp(-dt * 7) : 1))
    fill.color.copy(colors[0])
    const ratio = canvas.width / canvas.clientWidth
    const w = Math.max(1, Math.round(rect.width * ratio)),
      h = Math.max(1, Math.round(rect.height * ratio))
    const x = Math.round(rect.left * ratio),
      y = canvas.height - Math.round(rect.bottom * ratio)
    renderer.setViewport(x, y, w, h)
    renderer.setScissor(x, y, w, h)
    renderer.setScissorTest(true)
    camera.right = rect.width / (2 * unit())
    camera.left = -camera.right
    camera.top = rect.height / (2 * unit())
    camera.bottom = -camera.top
    camera.updateProjectionMatrix()
    smoke.mesh.count = sparks.mesh.count = 0
    rings.mesh.visible = effect === 'Ten Rings'
    scene.environment = rings.mesh.visible ? env : null
    sigils.visible = effect === 'Sigils'
    reveal.hidden = effect !== 'Portal'
    if (rings.mesh.visible) rings.draw(dt, colors, sparks, smoke, lite, still)
    if (sigils.visible) sigils.attachAt(anchor, time, colors[0])
    if (effect === 'Smoke' && !still)
      smoke.draw(
        time,
        dt,
        lite ? 600 : mobile.matches ? 800 : tier === 2 ? 4000 : 2000,
        colors[0],
        cursor,
        delta,
      )
    if (effect === 'Cursor trail') {
      if (t < 0.55 && cursor.length() > 3 && !still)
        trail.push(Math.sin(t * 8) * 0.58, Math.sin(t * 15) * 0.29, time)
      if (!still) trail.draw(sparks, time, colors, mobile.matches)
    }
    if (still && (effect === 'Smoke' || effect === 'Cursor trail'))
      sparks.add(0, 0, 1.3, 1.3, colors[0], 0.6)
    if (effect === 'Portal') {
      const r = portal(sparks, still ? 2 : t, colors[0], hot, lite || mobile.matches)
      reveal.style.clipPath = 'circle(' + r * unit() + 'px at center)'
    }
    if (effect === 'Hex bolt')
      bolt(sparks, smoke, still ? 0.49 : t % 1.82, target, colors[0], hot, still)
    delta.set(0, 0)
    for (const batch of [sparks, smoke]) {
      batch.mesh.visible = batch.mesh.count > 0
      if (batch.mesh.visible) batch.upload()
    }
    const scale = lite ? 0.82 : 1
    finish.render(
      renderer,
      scene,
      camera,
      Math.ceil(w * scale),
      Math.ceil(h * scale),
      glow,
      tier === 2 && rings.mesh.visible && !lite,
    )
  }
  frame = requestAnimationFrame(render)
  return {
    configure,
    restart,
    dispose() {
      cancelAnimationFrame(frame)
      unsubscribe()
      events.abort()
      sizeObserver.disconnect()
      visibility.disconnect()
      renderer.setScissorTest(false)
      renderer.clear()
      for (const resource of [rings, sigils, smoke, sparks, env, finish, renderer])
        resource.dispose()
    },
  }
}
