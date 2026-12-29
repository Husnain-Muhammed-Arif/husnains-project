import { useMemo } from 'react'
import { useThree } from '@react-three/fiber'
import { AdditiveBlending, BackSide, Color, ShaderMaterial, Vector2 } from 'three'

// A soft glow around a selected vessel or nerve: the same shape three times, each a bit wider and weaker.
// It only adds light, so it never hides what is behind it, and it also shows where a muscle covers the part.
// Not for muscles: these are large and bright enough, and their folds would get light patches.
const RINGS = [[3, 0.3], [7, 0.16], [13, 0.09]] // how wide, in screen points, and how strong
const cannotTap = () => null

const ring = (color, strength) =>
  new ShaderMaterial({
    uniforms: { color: { value: new Color(color) }, strength: { value: strength }, width: { value: 0 }, size: { value: new Vector2(1, 1) } },
    vertexShader: /* glsl */ `
      uniform float width;
      uniform vec2 size;
      void main() {
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        vec2 away = (projectionMatrix * modelViewMatrix * vec4(normal, 0.0)).xy * size;
        gl_Position.xy += away / max(length(away), 1e-6) * width / size * gl_Position.w * 2.0;
      }`,
    fragmentShader: /* glsl */ `
      uniform vec3 color;
      uniform float strength;
      void main() {
        gl_FragColor = vec4(color, strength);
        #include <colorspace_fragment>
      }`,
    side: BackSide,
    blending: AdditiveBlending,
    transparent: true,
    toneMapped: false,
    depthWrite: false,
    depthTest: false,
  })

// Many threads side by side add up to a bright yellow patch, so each gets less light.
const share = (id) => (/^cauda-/.test(id) ? 0.2 : /^spinal-(nerve|gang)|-roots$|^posterior-rami|^(cervical|thoracic|lumbar|sacral)-nerves$/.test(id) ? 0.4 : 1)

export default function Halo({ geometry, color, id }) {
  const less = share(id)
  const size = useThree((s) => s.size)
  const rings = useMemo(() => RINGS.map(([, strength]) => ring(color, strength * less)), [color, less])
  return rings.map((material, i) => (
    <mesh key={i} geometry={geometry} raycast={cannotTap} renderOrder={4} dispose={null}>
      <primitive object={material} attach="material" uniforms-width-value={RINGS[i][0]} uniforms-size-value={[size.width, size.height]} />
    </mesh>
  ))
}
