// Conservative two-pass chamfer distance, in CSS pixels. Include both palms
// even where the image is transparent or the animated spell has dissolved.
export function contactField(nav: HTMLElement, duo: Element, clearance: number) {
  const rect = nav.getBoundingClientRect()
  const step = 2
  const width = Math.ceil(rect.width / step), height = Math.ceil(rect.height / step)
  const mask = document.createElement('canvas')
  mask.width = width
  mask.height = height
  const ctx = mask.getContext('2d')!
  ctx.scale(1 / step, 1 / step)
  for (const image of duo.querySelectorAll<HTMLImageElement>('.scene-photo img')) {
    const b = image.getBoundingClientRect()
    if (image.naturalWidth) ctx.drawImage(image,b.left-rect.left,b.top-rect.top,b.width,b.height)
    else ctx.fillRect(b.left-rect.left,b.top-rect.top,b.width,b.height)
  }
  for (const el of duo.querySelectorAll('[data-palm],button[data-fold-ignore]')) {
    const b = el.getBoundingClientRect()
    ctx.beginPath()
    ctx.arc(b.left-rect.left+b.width/2,b.top-rect.top+b.height/2,b.width/2,0,Math.PI*2)
    ctx.fill()
  }
  const pixels = ctx.getImageData(0,0,width,height).data
  const d = new Float32Array(width*height)
  for (let i=0;i<d.length;i++) d[i] = pixels[i*4+3] > 8 ? 0 : 10000
  for (const dir of [1,-1]) {
    for (let i=dir===1?0:d.length-1;i>=0 && i<d.length;i+=dir) {
      const prev = i-dir*width
      if (prev<0 || prev>=d.length || i%width===0 || i%width===width-1) continue
      d[i] = Math.min(d[i], d[i-dir]+step, d[prev]+step,
        Math.min(d[prev-1],d[prev+1])+step*Math.SQRT2)
    }
  }
  const limit = (v:number,max:number) => Math.max(clearance,Math.min(max-clearance,v))
  const safe = clearance*1.09+step
  return (x:number,y:number) => {
    const bx=limit(x,rect.width), by=limit(y,rect.height)
    x=bx
    y=by
    for(let k=0;k<10;k++){
      const i=Math.floor(y/step)*width+Math.floor(x/step)
      if(d[i]>=safe) return {x,y}
      const dx=d[i+1]-d[i-1],dy=d[i+width]-d[i-width]
      const norm=Math.hypot(dx,dy)
      if(!norm) break
      const push=(safe-d[i]+1)/norm
      x=limit(x+dx*push,rect.width)
      y=limit(y+dy*push,rect.height)
    }
    // At a flat interior or a viewport edge find the closest clear sample.
    for(let r=step;r<Math.max(rect.width,rect.height);r+=step) {
      for(let j=0;j<48;j++){
        const a=j*Math.PI/24
        x=limit(bx+r*Math.cos(a),rect.width)
        y=limit(by+r*Math.sin(a),rect.height)
        if(d[Math.floor(y/step)*width+Math.floor(x/step)]>=safe) return {x,y}
      }
    }
    return {x:bx,y:by}
  }
}
