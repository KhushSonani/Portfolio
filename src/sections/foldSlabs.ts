import * as T from 'three'
import { token, tau } from '../fx/types'
import { fold } from './foldConfig'
type Point = [number, number]
type Slab = { corners: Point[]; tier: number; side: number }
const clamp = (x: number) => Math.min(1, Math.max(0, x))

function geometry(w: number, h: number, count: number) {
  const slabs: Slab[] = []
  const sectors = count / 3
  const point = (a: number, t: number): Point => {
    const x = Math.cos(a),
      y = Math.sin(a)
    const r = t === 3 ? 1 / Math.max(Math.abs(x), Math.abs(y)) : t * 0.37
    return [(w * (1 + r * x)) / 2, (h * (1 + r * y)) / 2]
  }
  for (let tier = 0; tier < 3; tier++)
    for (let side = 0; side < sectors; side++) {
      const a = (tau * side) / sectors,
        b = (tau * (side + 1)) / sectors
      const angles = [a, b]
      if (sectors === 3) angles.push((a + b) / 2)
      // Include every screen corner in the outside boundary.
      if (tier === 2)
        for (let j = 1; j < 8; j += 2) {
          const corner = (j * tau) / 8
          if (corner > a && corner < b) angles.push(corner)
        }
      angles.sort((x, y) => x - y)
      const corners = angles.map((v) => point(v, tier + 1))
      if (tier === 0) corners.push([w / 2, h / 2])
      else {
        corners.push(point(b, tier))
        if (sectors === 3) corners.push(point((a + b) / 2, tier))
        corners.push(point(a, tier))
      }
      // Alternate outer, radial and inner hinges.
      if (tier === 1) corners.unshift(corners.pop()!)
      if (tier === 2) corners.push(...corners.splice(0, angles.length))
      slabs.push({ corners, tier, side })
    }
  return slabs
}

// Both renderers use the same screen-space hinge transform.
function motion(
  { corners: [[x, y], [u, v]], tier, side }: Slab,
  w: number,
  h: number,
  sectors: number,
) {
  const axis = new T.Vector3(u - x, v - y, 0).normalize()
  const a = (tau * (side + 0.5)) / sectors
  const travel = [0.38, 0.63, 1.24][tier]
  const px = x - w / 2,
    py = y - h / 2
  const pivot = new T.Matrix4().makeTranslation(-px, -py, 0)
  const matrix = new T.Matrix4(),
    rotation = new T.Matrix4()
  return (progress: number, s: number) => {
    const delay = (tier * fold.ringStagger) / fold.openDuration
    const t = clamp((progress - delay) / (1 - delay))
    const k = (1 - 2 ** (-10 * t)) / (1 - 2 ** -10) + 0.06 * Math.sin(Math.PI * t) ** 4
    const phase = s * fold.driftSpeed + side + tier
    const angle =
      ((fold.maxFoldAngle - 5 + tier + fold.driftDegrees * Math.sin(phase)) * Math.PI) / 180
    const r = k * (travel + 0.035 * Math.sin(phase))
    matrix
      .makeRotationAxis(axis, -angle * k)
      .setPosition(px + w * 0.5 * r * Math.cos(a), py + h * 0.5 * r * Math.sin(a), 0)
      .multiply(pivot)
    return matrix.premultiply(
      rotation.makeRotationZ((tier === 1 ? -1 : 1) * k * (0.08 + s * 0.085)),
    )
  }
}

function mirror(parent: HTMLElement, source: HTMLCanvasElement) {
  const c = document.createElement('canvas')
  const size = Math.ceil(Math.hypot(source.width, source.height))
  c.width = c.height = size
  c.style.cssText =
    'position:absolute;left:50%;top:50%;translate:-50% -50%;filter:brightness(.72);width:' +
    Math.hypot(parent.clientWidth, parent.clientHeight) +
    'px'
  parent.append(c)
  const ctx = c.getContext('2d')!
  ctx.translate(size / 2, size / 2)
  const angle = tau / 12
  for (let i = 0; i < 12; i++) {
    ctx.save()
    ctx.rotate(i * angle)
    ctx.beginPath()
    ctx.moveTo(0, 0)
    ctx.lineTo(size, 0)
    ctx.lineTo(size * Math.cos(angle), size * Math.sin(angle))
    ctx.closePath()
    ctx.clip()
    if (i % 2) {
      ctx.rotate(angle)
      ctx.scale(1, -1)
    }
    // Sample the artwork, keeping labels away from the kaleidoscope centre.
    ctx.drawImage(source, -size * 0.25, -size * 0.29, size * 0.89, size * 0.8)
    ctx.restore()
  }
  return c
}

function engrave(source: HTMLCanvasElement, slabs: Slab[], w: number, h: number) {
  const ctx = source.getContext('2d')!
  ctx.save()
  ctx.setTransform(source.width / w, 0, 0, source.height / h, 0, 0)
  const colors = [token('strange-energy'), token('wanda-energy')]
  ctx.lineWidth = 2.6
  ctx.shadowBlur = 12
  for (const { corners, tier, side } of slabs) {
    const [a, b] = corners
    ctx.strokeStyle = ctx.shadowColor = colors[(tier + side) % 2]
    ctx.beginPath()
    for (const [x, y] of corners) ctx.lineTo(x, y)
    ctx.closePath()
    ctx.stroke()
    ctx.stroke()
    ctx.save()
    ctx.translate(...a)
    ctx.rotate(Math.atan2(b[1] - a[1], b[0] - a[0]))
    const length = Math.hypot(b[1] - a[1], b[0] - a[0])
    ctx.beginPath()
    for (let x = 16; x < length - 8; x += 32) {
      ctx.moveTo(x - 5, 0)
      ctx.lineTo(x, 5)
      ctx.lineTo(x + 5, 0)
      ctx.lineTo(x, -5)
      ctx.closePath()
      ctx.moveTo(x + 9, 0)
      ctx.lineTo(x + 9, 4)
    }
    ctx.stroke()
    ctx.restore()
  }
  ctx.restore()
}

function cssSlabs(parent: HTMLElement, source: HTMLCanvasElement, slabs: Slab[]) {
  const url = source.toDataURL()
  parent.style.perspective = Math.max(parent.clientWidth, parent.clientHeight) * 1.5 + 'px'
  const elements = slabs.map(({ corners }) => {
    const el = document.createElement('div')

    Object.assign(el.style, {
      position: 'absolute',
      inset: '0',
      background: 'url(' + url + ') center/100% 100%',
      clipPath: 'polygon(' + corners.map(([u, v]) => u + 'px ' + v + 'px').join(',') + ')',
      transformOrigin: 'center',
    })
    parent.append(el)
    return el
  })
  return {
    paint(matrices: T.Matrix4[]) {
      elements.forEach((el, i) => {
        el.style.transform = 'matrix3d(' + matrices[i].elements.join(',') + ')'
      })
    },
    dispose() {},
  }
}

function gpu(parent: HTMLElement, source: HTMLCanvasElement, slabs: Slab[], w: number, h: number) {
  const canvas = document.createElement('canvas')
  const context = canvas.getContext('webgl2', { alpha: true, antialias: true })
  if (!context) return cssSlabs(parent, source, slabs)
  const renderer = new T.WebGLRenderer({ canvas, context, alpha: true })
  renderer.setSize(w, h)
  canvas.style.position = 'absolute'
  canvas.style.inset = '0'
  parent.append(canvas)
  const d = Math.max(w, h) * 1.5
  const camera = new T.PerspectiveCamera((360 / Math.PI) * Math.atan(h / 2 / d), w / h, 1, d * 3)
  camera.position.z = d
  const scene = new T.Scene()
  const map = new T.CanvasTexture(source)
  map.colorSpace = T.SRGBColorSpace
  const material = new T.MeshBasicMaterial({ map, side: T.DoubleSide })
  const panels = slabs.map(({ corners }) => {
    const geo = new T.BufferGeometry()
    geo.setAttribute(
      'position',
      new T.Float32BufferAttribute(
        corners.flatMap(([u, v]) => [u - w / 2, h / 2 - v, 0]),
        3,
      ),
    )
    geo.setAttribute(
      'uv',
      new T.Float32BufferAttribute(
        corners.flatMap(([u, v]) => [u / w, 1 - v / h]),
        2,
      ),
    )
    geo.setIndex(
      T.ShapeUtils.triangulateShape(
        corners.map(([x, y]) => new T.Vector2(x, y)),
        [],
      ).flat(),
    )
    const mesh = new T.Mesh(geo, material)
    mesh.matrixAutoUpdate = false
    scene.add(mesh)
    return mesh
  })
  const flip = new T.Matrix4().makeScale(1, -1, 1)
  return {
    paint(matrices: T.Matrix4[]) {
      panels.forEach((mesh, i) => {
        mesh.matrix.copy(flip).multiply(matrices[i]).multiply(flip)
        mesh.matrixWorldNeedsUpdate = true
      })
      renderer.render(scene, camera)
    },
    dispose() {
      panels.forEach((mesh) => mesh.geometry.dispose())
      map.dispose()
      material.dispose()
      renderer.dispose()
    },
  }
}

export function buildFold(
  parent: HTMLElement,
  image: HTMLCanvasElement,
  mobile: boolean,
  lite: boolean,
) {
  const w = parent.clientWidth,
    h = parent.clientHeight
  const slabs = geometry(w, h, mobile ? fold.mobileSlabs : fold.desktopSlabs)
  parent.style.background = token('bg')
  const background = mirror(parent, image)
  const near = mirror(parent, image)
  near.style.maskImage = 'radial-gradient(circle,transparent 13%,currentColor 41%,transparent 69%)'
  near.style.filter = 'brightness(1.3)'
  const faces = document.createElement('div')
  faces.style.cssText = 'position:absolute;inset:0'
  parent.append(faces)
  const movers = slabs.map((s) => motion(s, w, h, slabs.length / 3))
  // Keep the incoming stones' capture free of seams.
  const texture = document.createElement('canvas')
  texture.width = image.width
  texture.height = image.height
  const paint = texture.getContext('2d')!
  paint.drawImage(image, 0, 0)
  paint.scale(texture.width / w, texture.height / h)
  engrave(texture, slabs, w, h)
  const renderer = lite ? cssSlabs(faces, texture, slabs) : gpu(faces, texture, slabs, w, h)
  return {
    draw(progress: number, seconds: number) {
      const push = 1 + (fold.zoom - 1) * (1 - (1 - progress) ** 3)
      parent.style.transform = 'scale(' + push + ')'
      background.style.transform =
        'rotate(' +
        seconds * fold.mirrorSpeed +
        'rad) scale(' +
        (1.03 + 0.025 * Math.cos(seconds)) +
        ')'
      near.style.transform =
        'translate(' +
        4 * Math.sin(seconds * 0.68) +
        '%,' +
        4 * Math.cos(seconds * 0.57) +
        '%) rotate(' +
        (-seconds * 0.11 - 0.26) +
        'rad) scale(' +
        (1.17 + 0.09 * Math.sin(seconds * 0.83)) +
        ')'
      faces.style.filter =
        'brightness(' +
        (1.24 + 1.3 * Math.sin(Math.PI * progress) + 0.12 * Math.cos(seconds * 3)) +
        ') drop-shadow(0 0 5px ' +
        token('strange-energy') +
        ')'
      renderer.paint(movers.map((move) => move(progress, seconds)))
    },
    dispose() {
      renderer.dispose()
      parent.replaceChildren()
    },
  }
}
