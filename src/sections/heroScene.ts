import { waveMaterial } from '../theme/waveMaterial'
import { watchGeometry } from '../engine/geometry'
import { locket } from '../data/locket'
import { quality } from '../engine/quality'
import { visionFx } from './visionFx'
import { heroFigure } from '../data/hero'
import * as T from 'three'
import { useEngine } from '../engine/store'
import { Particles, Smoke } from '../fx/particles'
import { Sigils } from '../fx/spells'
import { clamp, token } from '../fx/types'

export function mountHero(canvas: HTMLCanvasElement, root: HTMLElement) {
  const renderer = new T.WebGLRenderer({ canvas, alpha: true, antialias: true })
  const scene = new T.Scene()
  const camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 100)
  camera.position.z = 50
  const mobile = matchMedia('(max-width:700px), (pointer:coarse)')
  const energy = new T.Color(token('orange')),
    hot = new T.Color(token('light'))
  let eye: HTMLElement | null = null
  let smokeClock = 0
  const stoneTint = new T.Color(token('green-energy'))
  const portrait = mobile.matches ? heroFigure.mobile : heroFigure.desktop
  const { chest, pendant } = heroFigure
  const stoneMist = new Smoke(portrait, true)
  const sparks = new Particles(),
    mist = new Smoke(portrait, true)
  const runes = new Sigils()
  for (const layer of runes.circles) waveMaterial(layer.material)
  waveMaterial(mist.mesh.material)
  waveMaterial(sparks.mesh.material)
  const figure = root.querySelector<HTMLElement>('[data-figure]')!
  // Depth only. The DOM cutout stays sharp while the rune circles pass behind it.
  const mask = new T.TextureLoader().load(portrait, () => {
    dirty = true
  })
  const silhouette = new T.Mesh(
    new T.PlaneGeometry(),
    new T.MeshBasicMaterial({ map: mask, alphaTest: 0.25, colorWrite: false }),
  )
  scene.add(sparks.mesh, mist.mesh, stoneMist.mesh, runes, silhouette)
  const cursor = new T.Vector2(9, 9),
    delta = new T.Vector2(),
    aim = new T.Vector2(),
    offset = new T.Vector2()
  const centre = new T.Vector2()
  const events = new AbortController()
  const opts = { signal: events.signal }
  let frame = 0,
    clock = 0,
    last = 0,
    dirty = true,
    visible = true
  let width = 0,
    height = 0,
    unit = 1
  let box = figure.getBoundingClientRect()
  let mandalaWidth = box.width
  function resize() {
    width = canvas.clientWidth
    height = canvas.clientHeight
    camera.right = width / 2
    camera.left = -width / 2
    camera.top = height / 2
    camera.bottom = -height / 2
    camera.updateProjectionMatrix()
    renderer.setViewport(0, 0, canvas.width, canvas.height)
    box = figure.getBoundingClientRect()
    // Constrain the outer rune only in the two-column layout.
    const stacked = matchMedia('(max-width:700px) and (orientation:portrait), (max-width:560px)').matches
    const lane = figure.parentElement!.clientWidth
    mandalaWidth = Math.min(box.width * heroFigure.mandalaWidthRatio, stacked ? Infinity : lane * 0.52)
    unit = (box.width * 140) / 128
    dirty = true
  }
  const stopGeometry = watchGeometry([canvas, figure], resize)
  const view = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting
    if (!visible) {
      renderer.clear()
    }
    dirty = true
  })
  view.observe(root.querySelector('section')!)
  resize()

  document.addEventListener(
    'visibilitychange',
    () => {
      last = 0
      dirty = true
    },
    opts,
  )
  window.addEventListener('themeframe', () => { dirty = true }, opts)
  const unsubscribe = useEngine.subscribe((s, p) => {
    if (s.reducedMotion !== p.reducedMotion) dirty = true
  })
  function point(x: number, y: number) {
    aim.set((x / width - 0.5) * 10, (y / height - 0.5) * 8)
    const next = new T.Vector2(
      (x - box.left - box.width / 2) / unit,
      (box.top + box.height / 2 - y) / unit,
    )
    if (cursor.length() < 3) delta.add(next.clone().sub(cursor)).clampLength(0, 0.3)
    cursor.copy(next)
  }
  function move(e: PointerEvent) {
    if (!visible || useEngine.getState().reducedMotion) return
    box = figure.getBoundingClientRect()
    const x = e.clientX,
      y = e.clientY
    if (e.pointerType === 'mouse' || e.buttons) point(x, y)
  }
  root.addEventListener('pointermove', move, opts)
  root.addEventListener('pointerdown', move, opts)
  root.addEventListener(
    'pointerleave',
    () => {
      cursor.set(9, 9)
      aim.set(0, 0)
    },
    opts,
  )
  let vision: ReturnType<typeof visionFx> | undefined
  function draw(now: number) {
    frame = requestAnimationFrame(draw)
    const still = useEngine.getState().reducedMotion
    if (!visible && !document.hidden) {
      const node = vision ? null : root.querySelector<HTMLElement>('[data-vision]')
      if (node) vision = visionFx(node, renderer, camera, mobile)
      vision?.draw(now, still)
      return
    }
    if (!visible || document.hidden || (still && !dirty)) return
    dirty = false
    const dt = still ? 0 : Math.min(0.05, (now - (last || now)) / 1000)
    last = now
    clock += dt
    for (const batch of [sparks, mist, stoneMist]) batch.mesh.count = 0
    const cx = box.left + box.width / 2 - width / 2,
      cy = height / 2 - box.top - box.height / 2
    offset.lerp(aim, still ? 1 : 1 - Math.exp(-dt * 5))
    root.style.setProperty('--dx', (still ? 0 : offset.x).toFixed(2) + 'px')
    root.style.setProperty('--dy', (still ? 0 : offset.y).toFixed(2) + 'px')
    silhouette.scale.set(box.width, box.height, 1)
    silhouette.position.set(cx, cy, 0)
    centre.set(cx + box.width * (chest.x - 0.5), cy - box.height * (chest.y - 0.5))
    runes.attachAt(centre, clock * 0.58, energy)
    runes.position.z = -2
    runes.scale.setScalar(mandalaWidth * 0.53)
    for (const layer of runes.circles) layer.material.opacity = still ? 0.65 : 0.78
    sparks.mesh.position.set(0, 0, 2)
    sparks.mesh.scale.set(unit, unit, 1)
    mist.mesh.position.set(cx, cy, -2)
    mist.mesh.scale.set(unit, (box.height * 140) / 224, 1)
    if (!still) {
      eye ??= root.querySelector<HTMLElement>('[data-locket]')
      const { smoke } = locket
      const elapsed = eye?.dataset.cast ? now - Number(eye.dataset.cast) : 0
      const surge = clamp(
        Math.min(
          (elapsed - locket.flareMs) / (locket.openMs - locket.flareMs),
          (locket.totalMs - elapsed) / (locket.totalMs - locket.waveEndMs),
        ),
      )
      const reverse = eye?.dataset.direction === 'close'
      const density =
        (mobile.matches ? smoke.mobile : 1) * (quality.getState().lite ? smoke.lite : 1)
      const count = (smoke.idle + (smoke.burst - smoke.idle) * surge) * density
      smokeClock += dt * smoke.speed * (1 + surge) * (reverse ? -1 : 1)
      stoneMist.mesh.position.set(
        cx + box.width * (pendant.x - 0.5),
        cy - box.height * (pendant.y - 0.5),
        4,
      )
      stoneMist.mesh.scale.set(unit, unit, 1)
      for (let i = 0; i < count; i++) {
        const phase = smokeClock + i * 0.618
        const age = phase - Math.floor(phase)
        const a = i * 2.4 + age * smoke.curl
        const r = 0.022 + age * smoke.radius * (1 + surge)
        const size = smoke.size * (0.5 + age + surge * 0.4)
        stoneMist.add(
          Math.cos(a) * r,
          Math.sin(a) * r * 0.45 + age * smoke.rise * (1 + surge),
          size,
          size,
          stoneTint,
          smoke.opacity * (1 - age),
          a,
        )
      }
    }
    if (!still) {
      mist.draw(clock, dt, mobile.matches ? 650 : 1800, energy, cursor, delta)
      for (let i = 0; i < (mobile.matches ? 75 : 190); i++) {
        const a = (i * 0.618 + clock * (0.09 + (i % 9) * 0.012)) % 1
        const x = cx / unit + Math.sin(i * 63.2) * 0.56 + Math.sin(clock + i) * 0.035
        const y = cy / unit - 0.55 + a * 0.98
        sparks.add(
          x,
          y,
          0.006 + (i % 5) * 0.002,
          0.026,
          i % 7 ? energy : hot,
          Math.sin(a * Math.PI) * 0.9,
          i,
        )
      }
    }
    delta.set(0, 0)
    for (const batch of [sparks, mist, stoneMist]) {
      batch.mesh.visible = batch.mesh.count > 0
      if (batch.mesh.visible) batch.upload()
    }
    renderer.render(scene, camera)
  }
  frame = requestAnimationFrame(draw)
  return {
    dispose() {
      vision?.dispose()
      cancelAnimationFrame(frame)
      events.abort()
      stopGeometry()
      view.disconnect()
      unsubscribe()
      renderer.clear()
      for (const resource of [
        mask,
        stoneMist,
        silhouette.geometry,
        silhouette.material,
        sparks,
        mist,
        runes,
        renderer,
      ])
        resource.dispose()
    },
  }
}
