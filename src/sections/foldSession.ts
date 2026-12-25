import { foldAudio } from '../engine/audio'
import { fold } from './foldConfig'
import { capture } from './foldCapture'
import { buildFold } from './foldSlabs'

export async function prepareFold(area: HTMLElement, lite: boolean) {
  const mobile = matchMedia('(max-width:700px),(pointer:coarse)').matches
  const source = await capture(area, mobile ? fold.mobileScale : fold.desktopScale)
  const holder = document.createElement('div')
  holder.dataset.foldSurface = ''
  holder.style.cssText =
    'position:fixed;inset:0;overflow:hidden;visibility:hidden;pointer-events:none'
  area.append(holder)
  holder.style.position = 'absolute'
  try {
    const layer = buildFold(holder, source, mobile, lite)
    layer.draw(0, 0)
    holder.style.cssText = 'position:absolute;inset:0;overflow:hidden'
    return { dispose: layer.dispose, play }
    function play(
      host: HTMLElement,

      signal: AbortSignal,
      closing: () => boolean,
      done: () => void,
    ) {
      if (signal.aborted) return
      if (closing()) {
        done()
        return
      }
      holder.style.opacity = '0'
      host.append(holder)
      const start = performance.now()
      let frame = 0,
        progress = 0,
        last = start,
        reversed = false
      let audio: ReturnType<typeof foldAudio>
      let startedAudio = false
      function tick(now: number) {
        const elapsed = Math.max(0, now - start)
        const dt = Math.max(0, now - last)
        last = now
        if (!startedAudio) {
          startedAudio = true
          audio = foldAudio()
        }
        const back = closing()
        if (back && !reversed) {
          audio?.reverse()
          reversed = true
        }
        progress = Math.max(
          0,
          Math.min(1, progress + dt * (back ? -1 / fold.closeDuration : 1 / fold.openDuration)),
        )
        holder.style.opacity = String(Math.min(1, progress * 25))
        layer.draw(progress, elapsed / 1000)
        if (back && !progress) {
          done()
          return
        }
        frame = requestAnimationFrame(tick)
      }
      signal.addEventListener(
        'abort',
        () => {
          cancelAnimationFrame(frame)
          audio?.stop()

          holder.remove()
        },
        { once: true },
      )
      tick(start + 16)
    }
  } finally {
    holder.remove()
  }
}
