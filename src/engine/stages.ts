import { useEngine } from './store'

// The viewport centre selects a section and measures travel through it.
export function trackStages(content: HTMLElement) {
  let frame = 0
  function update() {
    frame = 0
    const centre = innerHeight / 2
    for (const section of content.querySelectorAll<HTMLElement>('[data-stage]')) {
      const { top, bottom, height } = section.getBoundingClientRect()
      if (top > centre || bottom <= centre) continue
      const start = Math.max(0, top + scrollY - centre)
      const end = Math.min(document.documentElement.scrollHeight - innerHeight,
        top + scrollY + height - centre)
      const progress = end > start ? Math.min(1, Math.max(0, (scrollY - start) / (end - start))) : 0
      useEngine.setState({ stage: section.dataset.stage, progress })
      return
    }
    useEngine.setState({ stage: null, progress: 0 })
  }
  function schedule() {
    if (!frame) frame = requestAnimationFrame(update)
  }
  const observer = new ResizeObserver(schedule)
  observer.observe(content)
  addEventListener('scroll', schedule, { passive: true })
  addEventListener('resize', schedule)
  update()
  return () => {
    cancelAnimationFrame(frame)
    observer.disconnect()
    removeEventListener('scroll', schedule)
    removeEventListener('resize', schedule)
  }
}
