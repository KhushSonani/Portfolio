import * as T from 'three'
import { tau } from './types'

function puff(noise: boolean) {
  const data = new Uint8Array(128 * 128)
  for (let i = 0; i < data.length; i++) {
    const x = ((i % 128) - 64) / 64,
      y = (Math.floor(i / 128) - 64) / 64
    let d = noise ? 0.6 : 1
    if (noise)
      for (let k = 1; k <= 16; k *= 2)
        d +=
          (Math.sin(6 * k * x + Math.sin(5 * k * y)) * Math.cos(7 * k * y - 3 * k * x) * 0.34) /
          Math.sqrt(k)
    data[i] = 255 * Math.max(0, 1 - x * x - y * y) ** 3 * Math.min(1, Math.max(0, d))
  }
  const map = new T.DataTexture(data, 128, 128, T.RedFormat)
  map.magFilter = T.LinearFilter
  map.needsUpdate = true
  return map
}

export class Particles {
  mesh: T.InstancedMesh<T.PlaneGeometry, T.ShaderMaterial>
  matrix = new T.Matrix4()
  alpha = new T.InstancedBufferAttribute(new Float32Array(5000), 1)
  constructor(private map = puff(false)) {
    const material = new T.ShaderMaterial({
      uniforms: { atlas: { value: map } },
      vertexShader: `
        attribute float density;
        varying vec2 tex;
        varying vec4 tint;
        void main(){
          tex=uv;
          tint=vec4(instanceColor,density);
          gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
        }`,
      fragmentShader: `
        uniform sampler2D atlas;
        varying vec2 tex;
        varying vec4 tint;
        void main(){
          gl_FragColor=vec4(tint.rgb,tint.a*texture2D(atlas,tex).r);
          #include <colorspace_fragment>
        }`,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
    })
    const mesh = (this.mesh = new T.InstancedMesh(new T.PlaneGeometry(), material, 5000))
    mesh.geometry.setAttribute('density', this.alpha)
    mesh.frustumCulled = false
    mesh.count = 0
    mesh.setColorAt(0, new T.Color())
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  }
  add(x: number, y: number, w: number, h: number, color: T.Color, alpha: number, angle = 0, z = 1) {
    if (alpha <= 0 || this.mesh.count >= 5000) return
    const i = this.mesh.count++,
      c = Math.cos(angle),
      s = Math.sin(angle)
    this.matrix.set(c * w, -s * h, 0, x, s * w, c * h, 0, y, 0, 0, 1, z, 0, 0, 0, 1)
    this.mesh.setMatrixAt(i, this.matrix)
    this.mesh.setColorAt(i, color)
    this.alpha.setX(i, alpha)
  }
  line(
    x: number,
    y: number,
    u: number,
    v: number,
    width: number,
    color: T.Color,
    alpha: number,
    z = 1,
  ) {
    this.add(
      (x + u) / 2,
      (y + v) / 2,
      Math.hypot(u - x, v - y) * 2,
      width,
      color,
      alpha,
      Math.atan2(v - y, u - x),
      z,
    )
  }
  upload() {
    for (const attr of [this.mesh.instanceMatrix, this.mesh.instanceColor!, this.alpha]) {
      attr.clearUpdateRanges()
      attr.addUpdateRange(0, this.mesh.count * attr.itemSize)
      attr.needsUpdate = true
    }
  }
  dispose() {
    this.mesh.dispose()
    this.mesh.geometry.dispose()
    this.mesh.material.dispose()
    this.map.dispose()
  }
}

export class Smoke extends Particles {
  seeds: number[] = []
  field = new Float32Array(4000 * 5)
  constructor(mask: string, useAlpha = mask.endsWith('.svg')) {
    super(puff(true))
    const img = new Image()
    img.onload = () => {
      const canvas = document.createElement('canvas')
      canvas.width = 128
      canvas.height = 224
      const ctx = canvas.getContext('2d')!
      ctx.drawImage(img, 0, 0, 128, 224)
      const pixels = ctx.getImageData(0, 0, 128, 224).data
      for (let i = 0; i < pixels.length; i += 4) if (pixels[i + (useAlpha ? 3 : 0)] > 120) this.seeds.push(i / 4)
    }
    img.src = mask
  }
  draw(t: number, dt: number, count: number, color: T.Color, cursor: T.Vector2, delta: T.Vector2) {
    if (!this.seeds.length) return
    const a = this.field
    for (let i = 0; i < count * 5; i += 5) {
      if (a[i + 2] <= 0) {
        const j = this.seeds[Math.floor(Math.random() * this.seeds.length)]
        a[i] = ((j % 128) - 64) / 140
        a[i + 1] = (112 - Math.floor(j / 128)) / 140
        a[i + 2] = a[i + 3] ? 1 : Math.random()
        a[i + 3] = 0.7 + Math.random()
        a[i + 4] = Math.random() * tau
      }
      const x = a[i],
        y = a[i + 1],
        life = a[i + 2],
        dx = x - cursor.x,
        dy = y - cursor.y
      const force = Math.max(0, 1 - Math.hypot(dx, dy) / 0.32)
      // Curl of a two-frequency stream function.
      const u = x * 9 + t,
        v = y * 9 - t
      a[i] +=
        dt * (0.085 * Math.sin(u) * Math.cos(v) + 0.04 * Math.cos(v * 2.3) + dx * force * 18) +
        delta.x * force * 0.7
      a[i + 1] +=
        dt *
          (0.14 - 0.085 * Math.cos(u) * Math.sin(v) - 0.04 * Math.sin(u * 2.3) + dy * force * 18) +
        delta.y * force * 0.7
      a[i + 2] -= dt * a[i + 3] * 0.53
      const r = (0.09 + 0.2 * (1 - life)) * a[i + 3]
      this.add(
        x,
        y,
        r,
        r,
        color,
        Math.sin(life * Math.PI) * 0.035 * Math.sqrt(4000 / count),
        a[i + 4] + t * 0.42,
      )
    }
  }
}
