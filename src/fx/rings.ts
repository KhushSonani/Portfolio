import * as T from 'three'
import { clamp, tau, token, type Mode } from './types'
import type { Particles } from './particles'

function engravings() {
  const w = 1024,
    h = 32
  const mask = new Uint8Array(w * h)
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const u = x % 32,
        v = y % 32
      const flip = (Math.floor(x / 32) * 13 + Math.floor(y / 32)) % 3
      const a = flip === 0 ? 31 - u : u,
        b = flip === 1 ? 31 - v : v
      const stroke =
        (a < 4 && b < 26) ||
        (b < 4 && a < 25) ||
        (a > 20 && a < 25 && b < 19) ||
        (b > 14 && b < 19 && a > 9 && a < 25) ||
        (a > 9 && a < 14 && b > 14)
      mask[y * w + x] = stroke && y > 3 && y < 29 ? 255 : 0
    }
  const normals = new Uint8Array(w * h * 4)
  for (let i = 0; i < mask.length; i++) {
    const read = (d: number) => mask[(i + d + mask.length) % mask.length]
    normals.set(
      [128 + (read(1) - read(-1)) * 0.38, 128 + (read(w) - read(-w)) * 0.38, 225, 255],
      i * 4,
    )
  }
  const normalMap = new T.DataTexture(normals, w, h)
  const light = new Uint8Array(w * h * 4)
  mask.forEach((v, i) => light.fill(v, i * 4, i * 4 + 4))
  const emissiveMap = new T.DataTexture(light, w, h)
  for (const map of [normalMap, emissiveMap]) {
    map.wrapS = map.wrapT = T.RepeatWrapping
    map.generateMipmaps = true
    map.minFilter = T.LinearMipMapLinearFilter
    map.magFilter = T.LinearFilter
    map.needsUpdate = true
  }
  return { normalMap, emissiveMap }
}

function band(segments: number) {
  const profile = [
    [0.78, -0.12],
    [0.97, -0.12],
    [1, -0.09],
    [1, 0.09],
    [0.97, 0.12],
    [0.78, 0.12],
    [0.75, 0.09],
    [0.75, -0.09],
    [0.78, -0.12],
  ]
  const geo = new T.LatheGeometry(
    profile.map(([x, y]) => new T.Vector2(x, y)),
    segments,
  )
  const uv = geo.attributes.uv
  for (let i = 0; i < uv.count; i++) uv.setY(i, [0, 1, 1, 0, 0, 1, 1, 0, 0][i % 9])
  geo.setAttribute(
    'offsetRune',
    new T.InstancedBufferAttribute(
      Float32Array.from({ length: 10 }, (_, i) => i * 0.137),
      1,
    ),
  )
  return geo
}

export class Rings {
  maps = engravings()
  material = new T.MeshStandardMaterial({
    ...this.maps,
    color: token('bronze'),
    metalness: 0.91,
    roughness: 0.34,
    envMapIntensity: 0.44,
    emissive: token('glyph'),
    side: T.DoubleSide,
  })
  mesh: T.InstancedMesh<T.LatheGeometry, T.MeshStandardMaterial>
  states = Array.from({ length: 10 }, (_, i) => ({
    point: new T.Vector3(),
    from: new T.Vector3(),
    axis: new T.Vector3(Math.cos(i * 3), 0.5, Math.sin(i * 2)).normalize(),
    tint: new T.Color(),
    spin: i * 2.7,
    trail: Array.from({ length: 14 }, () => new T.Vector3()),
  }))
  dummy = new T.Object3D()
  temp = new T.Vector3()
  mode: Mode = 'Orbit'
  age = 0
  clock = 0
  target = new T.Vector2(0.58, 0.45)
  constructor(mobile: boolean) {
    this.material.onBeforeCompile = (s) => {
      s.vertexShader =
        'attribute float offsetRune;\n' +
        s.vertexShader.replace(
          '#include <uv_vertex>',
          '#include <uv_vertex>\nvNormalMapUv.x += offsetRune; vEmissiveMapUv.x += offsetRune;',
        )
      // Instance colour drives light in the grooves only. Bronze stays constant.
      s.fragmentShader = s.fragmentShader
        .replace('#include <color_fragment>', '')
        .replace(
          '#include <emissivemap_fragment>',
          '#include <emissivemap_fragment>\ntotalEmissiveRadiance *= vColor;',
        )
    }
    this.mesh = new T.InstancedMesh(band(mobile ? 36 : 72), this.material, 10)
    this.mesh.frustumCulled = false
  }
  start(mode: Mode, target?: T.Vector2, hands?: T.Vector3[]) {
    if (mode === 'Return' && (this.mode === 'Orbit' || this.mode === 'Return')) {
      this.states.forEach(({ point }, i) =>
        point.set(0.38 + 0.26 * Math.cos((i * tau) / 10), 0.2 + 0.26 * Math.sin((i * tau) / 10), 0),
      )
    }
    this.mode = mode
    this.age = 0
    if (target) this.target.copy(target)
    this.states.forEach(({ point, from, trail }, i) => {
      if (mode !== 'Burst') from.copy(point)
      else if (hands) {
        from.copy(hands[i % 2])
        trail.forEach((v) => v.copy(from))
      } else from.set(0, 0, 0)
    })
  }
  draw(
    dt: number,
    colors: T.Color[],
    p: Particles,
    mist: Particles,
    lite: boolean,
    still: boolean,
    size = 1,
    radius = 1,
    count = 10,
  ) {
    this.clock += dt
    this.age += dt
    const { mode, age, clock, dummy } = this
    this.mesh.count = mode === 'Merge' && (age >= 0.72 || still) ? 1 : count
    this.states.forEach((s, i) => {
      if (i >= count) return
      const angle = (i * tau) / count + clock * 0.58
      const c = Math.cos(angle),
        b = Math.sin(angle)
      const orbit = this.temp.set(
        c * 0.64,
        b * 0.52 + 0.13 * Math.sin(angle * 3 + clock),
        Math.sin(angle * 2 + clock * 0.3) * 0.47,
      )
      orbit.multiplyScalar(radius)
      const chain = mode === 'Chain'
      const u = clamp((age - (chain ? i * 0.07 : 0)) / (mode === 'Return' ? 0.95 : 0.72))
      const cubic = u < 0.5 ? 4 * u * u * u : 1 - (-2 * u + 2) ** 3 / 2
      const back = 1 + 2.70158 * (u - 1) ** 3 + 1.70158 * (u - 1) ** 2
      if (mode === 'Launch' || chain)
        orbit.set(this.target.x + 0.34 * c, this.target.y + 0.34 * b, i * 0.035)
      if (mode === 'Merge') orbit.set(0, 0, i * 0.004)
      if (mode === 'Burst') orbit.multiplyScalar(1 + 0.28 * Math.sin(u * Math.PI))
      const moving = mode !== 'Orbit' && u < 1 && !still
      const previous = s.trail[0]
      if (moving)
        s.point.lerpVectors(s.from, orbit, mode === 'Return' || mode === 'Merge' ? cubic : back)
      else s.point.copy(orbit)
      const fast =
        moving && u > 0
          ? Math.min(1, (previous.distanceTo(s.point) / Math.max(0.001, dt)) * 0.4)
          : 0
      const merge = mode === 'Merge' ? (still ? 1 : cubic) : 0
      s.spin += dt * (0.42 + i * 0.036 + fast * 3)
      dummy.position.copy(s.point)
      dummy.quaternion.setFromAxisAngle(s.axis, s.spin)
      dummy.quaternion.slerp(
        new T.Quaternion().setFromAxisAngle(new T.Vector3(1, 0.16, 0.1).normalize(), 0.91),
        merge,
      )
      const scale = (0.16 + 0.017 * Math.sin(i * 7) + s.point.z * 0.052) * (1 - merge) + merge * 0.7
      dummy.scale.setScalar(scale * size)
      dummy.updateMatrix()
      this.mesh.setMatrixAt(i, dummy.matrix)
      s.tint.copy(colors[i % colors.length]).multiplyScalar(1.3 + fast * 2)
      this.mesh.setColorAt(i, s.tint)
      const tint = colors[i % colors.length]
      if (!still && merge < 0.99) {
        for (let k = s.trail.length - 1; k > 0; k--) {
          const v = s.trail[k].copy(s.trail[k - 1])
          if (v.lengthSq() > 0 && (!lite || k % 2 === 0))
            mist.add(
              v.x,
              v.y,
              0.36,
              0.29,
              tint,
              (1 - k / 14) * (0.019 + 0.12 * fast),
              clock + i,
              v.z - 0.06,
            )
        }
      }
      previous.copy(s.point)
      if (merge === 1 && i > 0) return
      let x = 0,
        y = 0
      const steps = lite ? 24 : 56
      for (let j = 0; j <= steps; j++) {
        const a = (j * tau) / steps
        const jitter = lite ? 0 : 0.055 * Math.sin(j * 43 + i + Math.floor(clock * 23))
        const v = this.temp
          .set(
            Math.cos(a) * (1.05 + jitter),
            0.16 * Math.sin(3 * a + clock * 4),
            Math.sin(a) * (1.05 + jitter),
          )
          .applyMatrix4(dummy.matrix)
        const power = 0.48 + 0.45 * Math.sin(a * 2 + clock * 4 + i)
        if (j && !lite) p.line(x, y, v.x, v.y, 0.008, tint, power * (0.8 + fast), v.z)
        if (j % 2 === 0) p.add(v.x, v.y, 0.094, 0.094, tint, power * (0.068 + fast * 0.2), 0, v.z)
        if (j % 5 === 0 && !still) mist.add(v.x, v.y, 0.19, 0.16, tint, power * 0.1, a + clock, v.z)
        x = v.x
        y = v.y
      }
    })
    this.mesh.instanceMatrix.needsUpdate = true
    this.mesh.instanceColor!.needsUpdate = true
  }
  dispose() {
    this.mesh.geometry.dispose()
    this.mesh.dispose()
    this.material.dispose()
    Object.values(this.maps).forEach((m) => m.dispose())
  }
}
