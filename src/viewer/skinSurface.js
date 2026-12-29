// Gives the skin fine pores and slightly uneven color. This is only a surface effect, like
// paint: it does not change the shape and does not copy anyone's real skin lines.

const NOISE = /* glsl */ `
varying vec3 vSkin;
float skinHash(vec3 p) {
  p = fract(p * 0.3183099 + 0.1);
  p *= 17.0;
  return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
}
float skinNoise(vec3 x) {
  vec3 i = floor(x);
  vec3 f = fract(x);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(mix(skinHash(i), skinHash(i + vec3(1, 0, 0)), f.x),
        mix(skinHash(i + vec3(0, 1, 0)), skinHash(i + vec3(1, 1, 0)), f.x), f.y),
    mix(mix(skinHash(i + vec3(0, 0, 1)), skinHash(i + vec3(1, 0, 1)), f.x),
        mix(skinHash(i + vec3(0, 1, 1)), skinHash(i + vec3(1, 1, 1)), f.x), f.y), f.z);
}
// Height in metres. Pores are about 1 mm apart.
float skinHeight(vec3 p) {
  return 0.00006 * skinNoise(p * 900.0) + 0.00004 * skinNoise(p * 1900.0);
}
`

// Without the pores, for simple graphics. The place on the skin is still passed on: numb skin gets its dots from it.
function plainSurface(shader) {
  shader.vertexShader = shader.vertexShader
    .replace('#include <common>', '#include <common>\nvarying vec3 vSkin;')
    .replace('#include <begin_vertex>', '#include <begin_vertex>\nvSkin = position;')
  shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vSkin;')
}

function finePores(shader) {
  shader.vertexShader = shader.vertexShader
    .replace('#include <common>', '#include <common>\nvarying vec3 vSkin;')
    .replace('#include <begin_vertex>', '#include <begin_vertex>\nvSkin = position;')
  shader.fragmentShader = shader.fragmentShader
    .replace('#include <common>', `#include <common>\n${NOISE}`)
    .replace(
      '#include <color_fragment>',
      /* glsl */ `#include <color_fragment>
      float blotch = skinNoise(vSkin * 90.0) + 0.5 * skinNoise(vSkin * 260.0) - 0.75;
      diffuseColor.rgb *= 1.0 + blotch * vec3(0.05, 0.13, 0.14);`,
    )
    .replace(
      '#include <normal_fragment_maps>',
      /* glsl */ `#include <normal_fragment_maps>
      {
        vec3 px = dFdx(vSkin);
        vec3 py = dFdy(vSkin);
        // From far away the pores are smaller than a pixel: fade them out, or they would flicker.
        float strength = 1.0 - smoothstep(0.0002, 0.0006, max(length(px), length(py)));
        if (strength > 0.0) {
          float h = skinHeight(vSkin);
          vec2 slope = strength * vec2(skinHeight(vSkin + px) - h, skinHeight(vSkin + py) - h);
          vec3 sx = dFdx(-vViewPosition);
          vec3 sy = dFdy(-vViewPosition);
          vec3 r1 = cross(sy, normal);
          vec3 r2 = cross(normal, sx);
          float det = dot(sx, r1);
          normal = normalize(abs(det) * normal - sign(det) * (slope.x * r1 + slope.y * r2));
        }
      }`,
    )
}

const plainKey = () => 'skin-plain'
const poresKey = () => 'skin'
// What a material needs to look like skin.
export const skinSurface = (pores) =>
  pores ? { onBeforeCompile: finePores, customProgramCacheKey: poresKey } : { onBeforeCompile: plainSurface, customProgramCacheKey: plainKey }
