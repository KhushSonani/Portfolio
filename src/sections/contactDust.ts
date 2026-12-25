const DESKTOP_DOTS = 3400
const MOBILE_DOTS = 850
const SPREAD = 52
const DISSOLVE_MS = 760

// Curl of a stream function made from travelling sine waves.
function curl(x: number, y: number, t: number) {
  const wave = Math.cos(x + y + t * 0.8)
  return [Math.cos(y - t) + wave, -Math.cos(x + t * 0.7) - wave]
}
export function dissolve(root: HTMLElement) {
  const canvas = root.querySelector('canvas')!
  const ctx = canvas.getContext('2d')!
  const images = Array.from(root.querySelectorAll('img'))
  const width = 386,
    height = 590
  canvas.width = width
  canvas.height = height
  const points: { x: number; y: number; color: string; phase: number }[] = []
  let frame = 0,
    last = 0,
    amount = 0,
    disposed = false
  function draw(now: number) {
    frame = 0
    const on = root.dataset.active === 'true'
    const dt = Math.min(55, now - last) / DISSOLVE_MS
    last = now
    amount = Math.max(0, Math.min(1, amount + (on ? dt : -dt)))
    ctx.clearRect(0, 0, width, height)
    if (!amount) return
    ctx.globalCompositeOperation = 'lighter'
    for (const dot of points) {
      const t = now / 1150 + dot.phase
      const [u, v] = curl(dot.x / 45, dot.y / 55, t)
      const size = 1.9 + Math.sin(t)
      ctx.globalAlpha = amount * (0.38 + 0.18 * Math.sin(t))
      ctx.fillStyle = dot.color
      ctx.fillRect(dot.x + u * SPREAD * amount, dot.y + (v * SPREAD - 35) * amount, size, size)
    }
    frame = requestAnimationFrame(draw)
  }
  function wake() {
    if (!frame && points.length && !disposed) frame = requestAnimationFrame(draw)
  }
  const watch = new MutationObserver(wake)
  watch.observe(root, { attributes: true, attributeFilter: ['data-active'] })
  Promise.all(images.map((i) => i.decode()))
    .then(() => {
      if (disposed) return
      for (const img of images) ctx.drawImage(img, 0, 0, width, height)
      const pixels = ctx.getImageData(0, 0, width, height).data
      ctx.clearRect(0, 0, width, height)
      const count = matchMedia('(max-width:700px)').matches ? MOBILE_DOTS : DESKTOP_DOTS
      for (let i = 0; i < count * 10 && points.length < count; i++) {
        const j = Math.floor(Math.random() * width * height)
        const k = j * 4
        if (pixels[k + 3] < 100) continue
        const color = 'rgb(' + pixels[k] + ' ' + pixels[k + 1] + ' ' + pixels[k + 2] + ')'
        points.push({ x: j % width, y: Math.floor(j / width), color, phase: Math.random() * 1.8 })
      }
      wake()
    })
    .catch(() => {
      /* The CSS fade remains available if decoding fails. */
    })
  return () => {
    disposed = true
    cancelAnimationFrame(frame)
    watch.disconnect()
    ctx.clearRect(0, 0, width, height)
  }
}
