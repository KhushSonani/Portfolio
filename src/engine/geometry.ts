// Native buttons use browser hit testing. Keep derived coordinates current too.
export function watchGeometry(elements: Element[], measure: () => void) {
  const controller = new AbortController()
  const options = { passive: true, signal: controller.signal }
  let frame = 0
  function refresh() {
    if (!frame) frame = requestAnimationFrame(() => {
      frame = 0
      measure()
    })
  }
  function density() {
    matchMedia('(resolution: ' + devicePixelRatio + 'dppx)').addEventListener('change', () => {
      density()
      refresh()
    }, { ...options, once: true })
  }
  density()
  const observer = new ResizeObserver(refresh)
  elements.forEach(el => observer.observe(el))
  for (const event of ['resize', 'orientationchange', 'scroll'])
    window.addEventListener(event, refresh, options)
  for (const event of ['fullscreenchange', 'webkitfullscreenchange'])
    document.addEventListener(event, refresh, options)
  window.visualViewport?.addEventListener('resize', refresh, options)
  return () => {
    controller.abort()
    observer.disconnect()
    cancelAnimationFrame(frame)
  }
}
