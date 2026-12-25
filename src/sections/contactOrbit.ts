import { contactField } from './contactField'
import { waveMaterial } from '../theme/waveMaterial'
import { paintEnergy } from '../theme/paintEnergy'
import { watchGeometry } from '../engine/geometry'
import * as T from 'three'
import { Rings } from '../fx/rings'
import { environment } from '../fx/studio'
import { tau, token } from '../fx/types'

export const orbit = {
  margin: 6,
  titleGap: 4,
  mobileWidth: 640,
  periodSeconds: 52,
  variation: 0.08,
  tilt: 0.24,
  brakeMs: 300,
  orbitMultiplier: 5,
  tumble: 0.46,
  spin: 0.48,
  chargeMultiplier: 4,
  hoverMultiplier: 7,
  chainMs: 100,
  releaseMs: 800,
  arcRate: 14,
  arcReach: 3.6,
  smokeCount: 14,
}

const jitter = () => (Math.random() * 2 - 1) * orbit.variation

export function mountOrbit(nav: HTMLElement, reduced: boolean, lite: boolean, flightMs: number) {
  const canvas = nav.querySelector('canvas')!
  const ctx = nav.querySelector<HTMLCanvasElement>('[data-arcs]')!.getContext('2d')!
  const duo = nav.previousElementSibling!
  const links = Array.from(nav.querySelectorAll('a'))
  const context = canvas.getContext('webgl2', { alpha: true, antialias: !lite })
  const renderer = context && new T.WebGLRenderer({ canvas, context, alpha: true })
  const scene = new T.Scene()
  const sky = renderer && environment()
  scene.environment = sky
  const camera = new T.OrthographicCamera(-1, 1, 1, -1, 1, 2400)
  camera.position.z = 1200
  const bands = renderer && new Rings(lite || innerWidth < orbit.mobileWidth)
  if (bands) {
    const light = new T.DirectionalLight(token('light'), 2)
    light.position.set(-1, 2, 4)
    bands.mesh.count = links.length
    waveMaterial(bands.material, true)
    bands.material.emissive.set(token('light'))
    scene.add(bands.mesh, light)
    nav.dataset.webgl = ''
  }
  const energy = token('crimson')
  const tokenLight = token('light')
  const colors = [new T.Color(energy), new T.Color(token('orange'))]
  const spacing = tau / links.length
  const state = links.map((link, i) => ({
    link, i, spin: i, phase: i * spacing - Math.PI / 2 + (reduced ? 0 : jitter() * spacing / 2),
    variation: reduced ? 0 : jitter(), tilt: i * spacing, brake: 0,
    x: 0, y: 0, depth: 0, hover: 0, charge: 0, rank: i, r: 0,
  }))
  let w = 0, h = 0, size = 0, frame = 0, last = 0, first = true
  let pad = 0, rx = 0, ry = 0, split = false, arcY = 0
  let project: ReturnType<typeof contactField>
  let charged = false, start = 0, lit = false
  const events = new AbortController()
  function request() {
    if (!frame) frame = requestAnimationFrame(draw)
  }
  function resize() {
    w = nav.clientWidth
    h = nav.clientHeight
    const mobile = innerWidth < orbit.mobileWidth
    size = links[0].offsetWidth
    pad = size * 0.54 + orbit.titleGap
    const box = duo.getBoundingClientRect()
    project = contactField(nav,duo,pad)
    rx = Math.min(w / 2 - pad,box.width * 0.46 + pad + orbit.margin)
    ry = Math.min(h / 2 - pad,box.height * 0.46 + pad + orbit.margin)
    split = mobile || w < box.width + 3 * pad
    arcY = Math.max(pad,(h-box.height)/2-pad)
    const dpr = Math.min(devicePixelRatio, lite ? 1 : 1.5)
    ctx.canvas.width = Math.round(w * dpr)
    ctx.canvas.height = Math.round(h * dpr)
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    renderer?.setPixelRatio(dpr)
    renderer?.setSize(w, h, false)
    Object.assign(camera, { left: -w / 2, right: w / 2, top: h / 2, bottom: -h / 2 })
    camera.updateProjectionMatrix()
    first = true
    request()
  }
  let previous = ''
  function checkSize() {
    const rect = duo.getBoundingClientRect()
    const bounds = nav.getBoundingClientRect()
    const key = [bounds.width, bounds.height, rect.width, rect.height,
      rect.x-bounds.x, rect.y-bounds.y, devicePixelRatio, document.fullscreenElement !== null,
      links[0].offsetWidth].join('/')
    if (previous === key) return
    previous = key
    resize()
  }
  const images = Array.from(duo.querySelectorAll<HTMLImageElement>('.scene-photo img'))
  for (const img of images) img.addEventListener('load', resize, {signal: events.signal})
  const stop = watchGeometry([nav, duo], checkSize)
  for (const name of ['fullscreenchange','webkitfullscreenchange']) {
    document.addEventListener(name,resize,{signal:events.signal})
  }
  window.addEventListener('pointermove', checkSize, { passive: true, signal: events.signal })
  window.addEventListener('themeframe', request, { signal: events.signal })
  for (const name of ['focusin', 'focusout', 'pointerover', 'pointerout'])
    nav.addEventListener(name, request, { signal: events.signal })
  const observer = new MutationObserver(request)
  observer.observe(nav, { attributes: true, attributeFilter: ['data-charged'] })

  function bolt(x: number, y: number, endX: number, endY: number, power: number) {
    ctx.globalAlpha = power
    ctx.beginPath()
    ctx.moveTo(x, y)
    for (let j = 1; j < 12; j++) {
      ctx.lineTo(x + (endX - x) * j / 12 + Math.random() * 9 - 4.5,
        y + (endY - y) * j / 12 + Math.random() * 9 - 4.5)
    }
    ctx.lineTo(endX, endY)
    ctx.stroke()
    ctx.lineWidth = 0.65
    const rim = ctx.strokeStyle
    ctx.strokeStyle = tokenLight
    ctx.stroke()
    ctx.strokeStyle = rim
    ctx.lineWidth = 1.6
  }
  function crackle(now: number, dt: number) {
    if (!state.some(s => s.charge > 0)) {
      if (lit) ctx.clearRect(0, 0, w, h)
      lit = false
      return
    }
    lit = true
    ctx.shadowBlur = 0
    ctx.globalCompositeOperation = 'destination-out'
    ctx.globalAlpha = 1 - Math.exp(-dt * 23)
    ctx.fillStyle = energy
    ctx.fillRect(0, 0, w, h)
    ctx.globalCompositeOperation = 'lighter'
    ctx.lineWidth = 1.6
    ctx.strokeStyle = paintEnergy(ctx, energy)
    ctx.shadowColor = token('wanda-energy')
    ctx.shadowBlur = lite ? 0 : 6
    for (const s of state) {
      if (!s.charge) continue
      if (Math.random() < dt * orbit.arcRate * (lite ? 0.33 : 1)) {
        const a = Math.random() * tau
        bolt(s.x + Math.cos(a) * s.r, s.y + Math.sin(a) * s.r,
          s.x + Math.cos(a + 0.74) * s.r, s.y + Math.sin(a + 0.74) * s.r, s.charge)
        const next = state[(s.i + 1) % state.length]
        if (next?.charge && (!split || (s.i !== 2 && s.i !== 4)) && Math.random() < 0.26) {
          const dx = next.x - s.x, dy = next.y - s.y, d = Math.hypot(dx, dy)
          if (d < size * orbit.arcReach) bolt(s.x + dx * s.r / d, s.y + dy * s.r / d,
            next.x - dx * next.r / d, next.y - dy * next.r / d, next.charge * s.charge)
        }
      }
      if (lite) continue
      ctx.shadowBlur = 0
      for (let j = 0; j < orbit.smokeCount; j++) {
        const age = (now * 0.0013 + j * 0.618) % 1, a = j * 2.4 + s.spin * 0.35 - age
        const x = s.x + Math.cos(a) * s.r, y = s.y + Math.sin(a) * s.r - age * 32
        const r = size * (0.09 + age * 0.16)
        const smoke = ctx.createRadialGradient(x, y, 0, x, y, r)
        smoke.addColorStop(0, token('wanda-energy'))
        smoke.addColorStop(1, 'transparent')
        ctx.globalAlpha = s.charge * (1 - age) * 0.12
        ctx.fillStyle = smoke
        ctx.fillRect(x - r, y - r, 2 * r, 2 * r)
      }
      ctx.shadowBlur = 6
    }
  }

  function draw(now: number) {
    frame = 0
    const dt = first ? 0 : Math.min(0.3, (now - last) / 1000)
    last = now
    const follow = first || reduced ? 1 : 1 - Math.exp(-dt * 12)
    if (charged !== (nav.dataset.charged === 'true')) {
      charged = !charged
      start = now
      const origin = duo.firstElementChild!.getBoundingClientRect()
      const box = nav.getBoundingClientRect()
      const distance = (s: typeof state[number]) =>
        Math.hypot(s.x + box.left - origin.left - origin.width / 2, s.y + box.top - origin.top - origin.height / 2)
      state.slice().sort((a,b) => distance(a) - distance(b)).forEach((s,i) => s.rank = i)
    }
    for (const s of state) {
      const { link, i } = s
      const hot = link.matches(':hover, :focus-visible')
      s.hover += ((hot ? 1 : 0) - s.hover) * follow
      const ramp = charged && now - start >= orbit.chainMs * s.rank
      s.charge = reduced ? Number(charged) : T.MathUtils.clamp(
        s.charge + (ramp ? dt * 6 : -dt * 1000 / orbit.releaseMs), 0, 1)
      const boost = s.charge * s.charge * (3 - 2 * s.charge)
      s.brake = T.MathUtils.clamp(s.brake + (hot ? 1 : -1) * dt * 1000 / orbit.brakeMs, 0, 1)
      const speed = hot ? 0 : 1 - s.brake * s.brake * (3 - 2 * s.brake)
      if (!reduced) {
        // Periodic speed variations keep neighbours in order on long visits.
        const next = state[(i + 1) % state.length]
        const gap = (next.phase - s.phase + tau) % tau
        const minGap = split ? 0 : 2 * Math.asin(Math.min(1, (size * 0.6 + 4) / Math.min(rx, ry)))
        const room = T.MathUtils.clamp((gap - minGap) / 0.2, 0, 1)
        const rate = tau / orbit.periodSeconds * (1 + s.variation * Math.sin(s.phase))
        s.phase += dt * rate * speed * room * (1 + boost * (orbit.orbitMultiplier - 1))
      }
      const a = s.phase
      if (split) {
        const top = i < 3
        const step = w / (top ? 3 : 2)
        const u = reduced ? 0 : Math.sin(a)
        s.x = step * (i - (top ? 0 : 3) + 0.5) + u * Math.max(0, step / 2 - size * 0.62)
        const t = (s.x - w / 2) / (w / 2)
        const edge = arcY + Math.abs(t)*size*0.16
        s.y = top ? edge : h - edge
      } else {
        s.x = w / 2 + rx * Math.cos(a)
        s.y = h / 2 + ry * Math.sin(a)
      }
      const clear = project(s.x,s.y)
      s.x = clear.x
      s.y = clear.y
      s.depth = Math.sin(a) * Math.sin(orbit.tilt)
      const launch = link.dataset.launch ? Math.min(1, (now - Number(link.dataset.launch)) / flightMs) : 0
      const scale = 1 + s.depth * 0.065 + s.hover * 0.03 + Math.sin(launch * Math.PI) * 0.01
      s.r = size * 0.48 * scale
      if (bands) {
        const { dummy } = bands
        s.spin += reduced ? 0 : dt * orbit.spin * (1 + boost * (orbit.chargeMultiplier - 1) + s.hover * (orbit.hoverMultiplier - 1))
        const tilt = reduced ? 0 : orbit.tumble * (1 - s.hover)
        dummy.position.set(s.x - w / 2, h / 2 - s.y, 120 * s.depth + 200 * s.hover)
        dummy.rotation.set(Math.PI / 2 + tilt * Math.sin(now * 0.00074 + i), s.spin,
          tilt * Math.cos(now * 0.00053 + s.tilt), 'ZXY')
        dummy.scale.setScalar(s.r)
        dummy.updateMatrix()
        bands.mesh.setMatrixAt(i, dummy.matrix)
        const tint = bands.states[i].tint.copy(colors[i % 2]).lerp(colors[0], boost)
          .multiplyScalar(2.1 + 0.65 * s.depth + s.hover * 2 + boost * 2)
        bands.mesh.setColorAt(i, tint)
      }
      link.style.transform = 'translate3d(' + s.x + 'px,' + s.y + 'px,0) scale(' + scale + ')'
      link.style.setProperty('--power', String((lite ? 0.2 : 0.46) + s.hover * 0.37 + boost * 0.48))
      link.style.opacity = String(hot ? 1 : 0.91 + s.depth * 0.36)
      if (hot) {
        link.dataset.above = String(s.y > h / 2)
        const half = Math.min(w / 2, (link.querySelector('small')!.offsetWidth * scale) / 2 + 6)
        link.style.setProperty('--shift', (T.MathUtils.clamp(s.x, half, w - half) - s.x) / scale + 'px')
      }
    }
    if (bands && renderer) {
      bands.mesh.instanceMatrix.needsUpdate = true
      bands.mesh.instanceColor!.needsUpdate = true
      renderer.render(scene, camera)
    }
    if (!reduced) crackle(now, dt)
    if (first) nav.dataset.ready = ''
    first = false
    if (!reduced) request()
  }
  checkSize()
  return () => {
    cancelAnimationFrame(frame)
    observer.disconnect()
    stop()
    events.abort()
    bands?.dispose()
    sky?.dispose()
    renderer?.clear()
    renderer?.dispose()
    ctx.clearRect(0, 0, w, h)
    delete nav.dataset.ready
    delete nav.dataset.webgl
    links.forEach((link) => link.removeAttribute('style'))
  }
}
