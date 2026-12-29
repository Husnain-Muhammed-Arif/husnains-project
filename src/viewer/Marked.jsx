import { useMemo } from 'react'
import { useThree } from '@react-three/fiber'
import { Color, DoubleSide, GreaterDepth, LessEqualDepth, MeshBasicMaterial, ShaderMaterial, Vector2 } from 'three'
import { BLEND, colorOf } from './models.js'
import { useQuality } from '../settings/useSettings.js'
import { skinSurface } from './skinSurface.js'

// How a selected (orange) or connected (blue) part looks. It keeps its own shape: light and shadow, the lines of its
// fibres, and pale tendons or cartilage. Only the color is another one.
const cannotTap = () => null
const NO_BLEND = new Color('#000000')

const COLORING = /* glsl */ `
  float markLight = dot(outgoingLight, vec3(0.2126, 0.7152, 0.0722));
  vec3 markOwn = uMark;
  #ifdef USE_COLOR
    vec3 markWay = uPaleEnd - uPlainEnd;
    float markPale = clamp(dot(vColor.rgb - uPlainEnd, markWay) / max(dot(markWay, markWay), 1e-5), 0.0, 1.0) * uTendon;
    vec3 markTint = uMark / max(uMark.r, max(uMark.g, uMark.b));
    markOwn = mix(uMark, mix(markTint, vec3(1.0), 0.4), 0.6 * markPale);
  #endif
  outgoingLight = markOwn * mix(0.1, 1.12, clamp((markLight - 0.06) / 0.56, 0.0, 1.0));
  outgoingLight = mix(outgoingLight, vec3(1.0), 0.35 * smoothstep(0.5, 1.2, markLight)) * uStrong;
  #include <opaque_fragment>`

// The whole depth of the picture, pressed into a thin slice in front of everything else. There the part covers itself
// the right way round, but nothing else covers it. 0: the front slice, for the selected part. 1: just behind it.
const inFront = (slice) => `#include <project_vertex>
  gl_Position.z = (${(-1 + slice * 0.1).toFixed(2)} + 0.05 * (gl_Position.z / gl_Position.w + 1.0)) * gl_Position.w;`
const NOWHERE = null

// What a material needs for this look. strong: brighter than normal, for a part the mouse points at.
export function markLook(color, layer, pores, strong = 1, slice = NOWHERE) {
  const tendon = layer === 'muscles' || layer === 'bones'
  return {
    onBeforeCompile: (shader) => {
      if (layer === 'skin') skinSurface(pores).onBeforeCompile(shader)
      Object.assign(shader.uniforms, {
        uMark: { value: new Color(color) },
        uPlainEnd: { value: colorOf[layer] },
        uPaleEnd: { value: BLEND[layer] ?? NO_BLEND },
        uTendon: { value: tendon ? 1 : 0 },
        uStrong: { value: strong },
      })
      if (slice !== NOWHERE) shader.vertexShader = shader.vertexShader.replace('#include <project_vertex>', inFront(slice))
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', '#include <common>\nuniform vec3 uMark;\nuniform vec3 uPlainEnd;\nuniform vec3 uPaleEnd;\nuniform float uTendon;\nuniform float uStrong;')
        .replace('#include <roughnessmap_fragment>', 'diffuseColor.rgb = vec3(0.5);\n#include <roughnessmap_fragment>')
        .replace('#include <opaque_fragment>', COLORING)
    },
    customProgramCacheKey: () => `marked ${layer === 'skin' ? `skin ${pores}` : ''} ${slice}`,
  }
}

// First only the depth of the part, so of its own walls just the nearest one shows.
const depths = [0, 1].map((slice) => {
  const material = new MeshBasicMaterial({ colorWrite: false, transparent: true, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 4 })
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader.replace('#include <project_vertex>', inFront(slice))
  }
  material.customProgramCacheKey = () => `depth ${slice}`
  return material
})

// How much of a connected part shows through a large selected part in front of it. A thin one would get lost, so more of it.
const BEHIND = 0.14
const THIN_BEHIND = 0.65

// The part once more, over whatever lies in front of it, so a covered part can still be found.
// mixed: for a connected part, when a large part is selected. Then both are in the front slice, so the one that is nearer
// covers the other, and the one behind it shows faintly through. Without it a selected part lies over the connected ones,
// because a nerve, vessel or lymph node is small and would get lost. thin: this part is such a small one.
export function ShinesThrough({ geometry, color, layer, pores, opacity, selected, mixed, thin }) {
  const slice = selected || mixed ? 0 : 1
  const at = selected ? 4.6 : mixed ? 5.2 : 4.2
  const look = useMemo(() => markLook(color, layer, pores, 1, slice), [color, layer, pores, slice])
  return (
    <>
      <mesh geometry={geometry} material={depths[slice]} renderOrder={at} raycast={cannotTap} dispose={null} />
      {(mixed ? [false, true] : [false]).map((behind) => (
        <mesh key={String(behind)} geometry={geometry} renderOrder={behind ? 5.1 : at + 0.2} raycast={cannotTap}>
          <meshStandardMaterial
            key={`${color} ${layer} ${pores} ${slice}`}
            vertexColors={Boolean(geometry.attributes.color)}
            roughness={0.45}
            transparent
            opacity={!behind ? opacity : thin ? THIN_BEHIND : BEHIND}
            depthFunc={behind ? GreaterDepth : LessEqualDepth}
            toneMapped={false}
            depthWrite={false}
            {...look}
          />
        </mesh>
      ))}
    </>
  )
}

// A soft light around the outline of a selected muscle, bone or organ. It lies just behind the front slice, so it never
// covers the surface of the part. The same shape a few times, each narrower and a little nearer. All of one is at the
// same depth, so no place gets the light twice. How wide, in screen points, and how strong:
const RIMS = {
  7: [[15, 0.04], [12.5, 0.05], [10, 0.07], [8, 0.08], [6, 0.11], [4.2, 0.16], [3, 0.3]],
  4: [[15, 0.07], [10.5, 0.11], [6.5, 0.18], [3.5, 0.4]],
  2: [[6.5, 0.18], [3.5, 0.4]],
}
const rim = (color, strength, i) =>
  new ShaderMaterial({
    uniforms: { color: { value: new Color(color) }, strength: { value: strength }, width: { value: 0 }, size: { value: new Vector2(1, 1) } },
    vertexShader: /* glsl */ `
      uniform float width;
      uniform vec2 size;
      void main() {
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        vec2 away = (projectionMatrix * modelViewMatrix * vec4(normal, 0.0)).xy * size;
        gl_Position.xy += away / max(length(away), 1e-6) * width / size * gl_Position.w * 2.0;
        gl_Position.z = ${(-0.892 - i * 0.001).toFixed(3)} * gl_Position.w;
      }`,
    fragmentShader: /* glsl */ `
      uniform vec3 color;
      uniform float strength;
      void main() {
        gl_FragColor = vec4(color, strength);
        #include <colorspace_fragment>
      }`,
    side: DoubleSide,
    transparent: true,
    toneMapped: false,
  })

// small: half as wide, or a lymph node would be only a spot of light.
export function Rim({ geometry, color, small }) {
  const size = useThree((s) => s.size)
  const steps = RIMS[useQuality().rims]
  const rims = useMemo(() => steps.map(([, strength], i) => rim(color, strength, i)), [color, steps])
  return (
    <>
      <mesh geometry={geometry} material={depths[0]} renderOrder={4.6} raycast={cannotTap} dispose={null} />
      {rims.map((material, i) => (
        <mesh key={i} geometry={geometry} raycast={cannotTap} renderOrder={4.65 + i / 100} dispose={null}>
          <primitive object={material} attach="material" uniforms-width-value={steps[i][0] * (small ? 0.45 : 1)} uniforms-size-value={[size.width, size.height]} />
        </mesh>
      ))}
    </>
  )
}
