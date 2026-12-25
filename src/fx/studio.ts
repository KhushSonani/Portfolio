import * as T from 'three'
import { token } from './types'

// A neutral sky and two long softboxes for legible reflections at small sizes.
export function environment() {
  const canvas = document.createElement('canvas')
  canvas.width = 512
  canvas.height = 256
  const ctx = canvas.getContext('2d')!
  const ramp = ctx.createLinearGradient(0, 0, 0, 256)
  for (const [i, name] of ['light', 'bronze', 'metal-shadow', 'light', 'metal-shadow'].entries())
    ramp.addColorStop(i / 4, token(name))
  ctx.fillStyle = ramp
  ctx.fillRect(0, 0, 512, 256)
  ctx.fillStyle = token('light')
  ctx.fillRect(72, 36, 40, 169)
  ctx.fillRect(322, 43, 90, 55)
  const map = new T.CanvasTexture(canvas)
  map.mapping = T.EquirectangularReflectionMapping
  map.colorSpace = T.SRGBColorSpace
  return map
}

// Half-resolution highlight pass keeps bloom local to the preview.
export class Finish {
  target = new T.WebGLRenderTarget(1, 1, { depthTexture: new T.DepthTexture(1, 1) })
  blur = new T.WebGLRenderTarget(1, 1, { depthBuffer: false })
  camera = new T.OrthographicCamera(-1, 1, 1, -1, 0, 2)
  uniforms = {
    depth: { value: this.target.depthTexture },
    frame: { value: this.target.texture },
    halo: { value: this.blur.texture },
    pixel: { value: new T.Vector2() },
    glow: { value: 1 },
    focus: { value: 0 },
  }
  plane = new T.PlaneGeometry(2, 2)
  pass(fragmentShader: string) {
    return new T.Mesh(
      this.plane,
      new T.ShaderMaterial({
        uniforms: this.uniforms,
        depthTest: false,
        depthWrite: false,
        vertexShader: 'varying vec2 v; void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',
        fragmentShader:
          `varying vec2 v; uniform sampler2D frame,halo,depth; uniform vec2 pixel; uniform float glow,focus;
      vec4 sampleRing(sampler2D img, float radius){
        vec4 sum=vec4(0.);
        for(int i=0;i<8;i++){
          float a=float(i)*.785398;
          sum+=texture2D(img,v+vec2(cos(a),sin(a))*pixel*radius);
        }
        return sum*.125;
      }
      void main(){` +
          fragmentShader +
          '}',
      }),
    )
  }
  highlights = this.pass(`
    vec4 c=sampleRing(frame,2.)*.6+sampleRing(frame,5.)*.4;
    gl_FragColor=vec4(max(c.rgb-.09,0.),c.a);`)
  final = this.pass(`
    vec4 c=texture2D(frame,v);
    if(focus>0.)c=mix(c,sampleRing(frame,1.4),focus*(1.-smoothstep(.34,.39,texture2D(depth,v).r)));
    vec3 bloom=texture2D(halo,v).rgb+sampleRing(halo,8.).rgb*.65;
    gl_FragColor=vec4(c.rgb+bloom*glow*.52,max(c.a,max(bloom.r,bloom.g)));
    #include <colorspace_fragment>
  `)
  render(
    renderer: T.WebGLRenderer,
    scene: T.Scene,
    camera: T.Camera,
    w: number,
    h: number,
    glow: number,
    focus: boolean,
  ) {
    this.target.setSize(w, h)
    this.blur.setSize(Math.ceil(w / 2), Math.ceil(h / 2))
    this.uniforms.pixel.value.set(1 / w, 1 / h)
    this.uniforms.glow.value = glow
    this.uniforms.focus.value = focus ? 0.58 : 0
    renderer.setRenderTarget(this.target)
    renderer.render(scene, camera)
    renderer.setRenderTarget(this.blur)
    renderer.render(this.highlights, this.camera)
    renderer.setRenderTarget(null)
    renderer.render(this.final, this.camera)
  }
  dispose() {
    this.plane.dispose()
    this.highlights.material.dispose()
    this.final.material.dispose()
    this.target.depthTexture?.dispose()
    this.target.dispose()
    this.blur.dispose()
  }
}
