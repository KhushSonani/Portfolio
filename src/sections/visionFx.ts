import { waveMaterial } from '../theme/waveMaterial'
import * as T from 'three'
import { Particles, Smoke } from '../fx/particles'
import { quality } from '../engine/quality'
import { token } from '../fx/types'
import { vision as c } from './visionConfig'

export function visionFx(
  node: HTMLElement,
  renderer: T.WebGLRenderer,
  camera: T.OrthographicCamera,
  mobile: MediaQueryList,
) {
  const scene = new T.Scene(),
    group = new T.Group(),
    smoke = new Smoke(mobile.matches ? c.mobile : c.desktop, true),
    sparks = new Particles()
  const mist = new T.Color(),
    core = new T.Color()
  const swirl = new Smoke(mobile.matches ? c.mobile : c.desktop, true)
  const bolts = new Particles()
  const orbs = Array.from(
    node.parentElement!.querySelectorAll<HTMLElement>('[data-thought] b'),
    (gem) => ({ gem, until: 0, angle: 0 }),
  )
  const pointer = new T.Vector2(-1000, -1000)
  function move(e: PointerEvent) {
    pointer.set(e.clientX, e.clientY)
  }
  function leave() {
    pointer.set(-1000, -1000)
  }
  window.addEventListener('pointermove', move)
  document.addEventListener('pointerleave', leave)
  window.addEventListener('pointerup', leave)
  const color = new T.Color(),
    cursor = new T.Vector2(3, 3),
    delta = new T.Vector2()
  const mask = new T.TextureLoader().load(mobile.matches ? c.mobile : c.desktop)
  const depth = new T.Mesh(
    new T.PlaneGeometry(),
    new T.MeshBasicMaterial({ map: mask, alphaTest: 0.45, colorWrite: false }),
  )
  for (const batch of [smoke, sparks, swirl, bolts]) waveMaterial(batch.mesh.material)
  group.add(depth, smoke.mesh, sparks.mesh)
  scene.add(group, swirl.mesh, bolts.mesh)
  swirl.mesh.position.z = bolts.mesh.position.z = 3
  smoke.mesh.scale.set(140 / 128, 140 / 224, 1)
  smoke.mesh.position.z = -2
  let last = 0,
    visible = false
  const observer = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting
  })
  observer.observe(node)
  return {
    draw(now: number, still: boolean) {
      if (!visible || still) {
        if (last) renderer.clear()
        last = 0
        return
      }
      const rect = node.getBoundingClientRect()
      group.position.set(
        rect.left + rect.width / 2 - camera.right,
        camera.top - rect.top - rect.height / 2,
        0,
      )
      group.scale.set(rect.width, rect.height, 1)
      const lite = quality.getState().lite,
        dt = Math.min(0.05, (now - (last || now)) / 1000),
        t = now / 1000
      last = now
      color.set(token('gold'))
      mist.set(token('crimson'))
      core.set(token(c.tokens.core))
      cursor.set(
        (((pointer.x - rect.left) / rect.width - 0.5) * 128) / 140,
        ((0.5 - (pointer.y - rect.top) / rect.height) * 224) / 140,
      )
      smoke.mesh.count = sparks.mesh.count = 0
      smoke.draw(
        t * 0.6,
        dt * 0.63,
        lite ? c.liteSmoke : mobile.matches ? c.smoke / 2 : c.smoke,
        mist,
        cursor,
        delta,
      )
      for (let i = 0; i < (lite ? c.liteSparks : c.sparks); i++) {
        const age = (t * 0.24 + i * 0.618) % 1
        const [x, y] = i % 3 === 2 ? c.stone : c.hands[i % 2]
        sparks.add(
          x - 0.5 + Math.sin(i * 37 + age) * 0.15,
          0.5 - y + age * 0.18,
          0.012,
          0.009,
          color,
          Math.sin(age * Math.PI) ** 4 * 0.85,
          i,
        )
      }
      // Batches in screen pixels so dust and lightning stay round in portrait.
      bolts.mesh.count = swirl.mesh.count = 0
      for (let i = 0; i < (lite ? 3 : 10); i++) {
        const life = (t * 0.083 + i * 0.618) % 1
        const x = group.position.x + rect.width * (Math.sin(i * 34 + life * 2) * 0.52)
        const y = group.position.y + rect.height * (life - 0.5)
        const alpha = Math.sin(life * Math.PI) * 0.65
        const radius = 2 + (i % 4)
        bolts.add(x, y, 32, 32, color, alpha * 0.33)
        for (let j = 0; j < 6; j++) {
          const a = (j * Math.PI) / 3 + t * 0.32 + i,
            b = a + Math.PI / 3
          bolts.line(
            x + radius * Math.cos(a),
            y + radius * Math.sin(a),
            x + radius * Math.cos(b),
            y + radius * Math.sin(b),
            2,
            color,
            alpha,
          )
        }
      }
      if (node.parentElement?.matches('[data-open=true], [data-leaving=true]')) {
        orbs.forEach((orb, i) => {
          if (!Number(orb.gem.parentElement!.style.opacity)) return
          const box = orb.gem.getBoundingClientRect()
          const r = box.width / 2,
            x = box.left + r - camera.right,
            y = camera.top - box.top - r
          if (r < 10 || Math.abs(x) > camera.right + 3 * r || Math.abs(y) > camera.top + 3 * r)
            return
          const hot = orb.gem.parentElement!.matches(':hover,:focus-visible,:active')
          const count = lite ? c.liteOrbSmoke : c.orbSmoke
          for (let j = 0; j < count; j++) {
            const a = t * (1.2 + (j % 3) * 0.35) + i + j * 2.4
            const d = r * (1.05 + 0.24 * Math.sin(3 * a + j))
            swirl.add(
              x + Math.cos(a) * d,
              y + Math.sin(a) * d,
              r * 2.2,
              r * 1.55,
              mist,
              hot ? 0.46 : 0.23,
              a + t,
            )
          }
          const rate = (lite ? c.liteArcRate : c.arcRate) * (hot ? c.hoverBoost : 1)
          if (Math.random() < 1 - Math.exp(-rate * dt)) {
            orb.until = now + c.arcMs
            orb.angle = Math.random() * Math.PI * 2
          }
          if (now >= orb.until) return
          let u = x + r * Math.cos(orb.angle),
            v = y + r * Math.sin(orb.angle)
          for (let j = 1; j <= 10; j++) {
            const a = orb.angle + j * 0.16,
              d = r * (1 + Math.random() * 0.34)
            const px = x + d * Math.cos(a),
              py = y + d * Math.sin(a)
            bolts.line(u, v, px, py, 5, color, 0.8)
            bolts.line(u, v, px, py, 2, core, 1)
            u = px
            v = py
          }
        })
      }
      if (swirl.mesh.count) swirl.upload()
      bolts.upload()
      smoke.upload()
      sparks.upload()
      renderer.render(scene, camera)
    },
    dispose() {
      observer.disconnect()
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', leave)
      document.removeEventListener('pointerleave', leave)
      for (const item of [mask, depth.geometry, depth.material, smoke, sparks, swirl, bolts])
        item.dispose()
    },
  }
}
