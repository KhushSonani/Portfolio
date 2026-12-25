import * as T from 'three'
import { wave } from './convert'
import { token } from '../fx/types'

// Materials keep their Sanctum input. Only the energy channel is interpolated,
// never the bronze body, white highlights or permanently green stone.
export function waveMaterial(material: T.Material, band = false) {
  const uniforms = {
    uWaveCenter: { value: new T.Vector2() },
    uWaveRadius: { value: 0 },
    uFeather: { value: 0 },
    uProgress: { value: 0 },
    uEmerald: { value: new T.Color(token('green-energy')) },
    uPixel: { value: new T.Vector2() },
  }
  const compile = material.onBeforeCompile.bind(material)
  material.onBeforeCompile = (shader, renderer) => {
    compile(shader, renderer)
    Object.assign(shader.uniforms, uniforms)
    const prefix = `
      uniform vec2 uWaveCenter, uPixel;
      uniform float uWaveRadius, uFeather, uProgress;
      uniform vec3 uEmerald;
      vec3 waveTint(vec3 base) {
        if (base.r <= base.g || base.b > base.r * .8) return base;
        float d = length(gl_FragCoord.xy * uPixel - uWaveCenter);
        float m = uFeather > 0. ? smoothstep(0., uFeather, uWaveRadius - d) : uProgress;
        return mix(base, uEmerald * ${band ? 'max(1., base.r)' : '1.'}, m);
      }
    `
    shader.fragmentShader = prefix + (band
      ? shader.fragmentShader.replace('totalEmissiveRadiance *= vColor;', 'totalEmissiveRadiance *= waveTint(vColor);')
      : shader.fragmentShader.replace('#include <colorspace_fragment>',
        'gl_FragColor.rgb = waveTint(gl_FragColor.rgb);\n#include <colorspace_fragment>'))
  }
  material.onBeforeRender = renderer => {
    const canvas = renderer.domElement
    const rect = canvas.getBoundingClientRect()
    uniforms.uPixel.value.set(rect.width / canvas.width, rect.height / canvas.height)
    uniforms.uWaveCenter.value.set(wave.x - rect.left, rect.bottom - wave.y)
    uniforms.uWaveRadius.value = wave.radius
    uniforms.uFeather.value = wave.feather
    uniforms.uProgress.value = wave.mix
  }
}
