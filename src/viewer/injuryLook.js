import { Color, Raycaster, Vector3, Vector4 } from 'three'
import { SKIN_NERVES } from '../injury/effects.js'
import { fingerLines, inRegion, markFingers } from './fingers.js'
import { skinSurface } from './skinSurface.js'

// How each sign of Injury mode looks. The key in injury.css shows small pictures of the same looks.
export const HEALTHY = '#e9d9cf'
const DARK = new Color('#262c30')
const PALE = new Color(HEALTHY)
const SORE = new Color('#ff3d6e')
const BAND = new Color('#35b27f')
const NUMB = new Color('#7d55f0')
const NUMB_DOT = new Color('#3a1fa0')
const EVERYWHERE = 1e3

// Shared by all nerves, so their lights move together. Set in InjuryOverlay.jsx.
export const clock = { value: 0 }

const HEAD = 'varying vec3 vSpot;\nuniform vec3 uDark;\nuniform vec3 uPale;\nuniform float uBelow;\nuniform float uTime;'

// code: colors one point. vSpot is where it is, in metres, with y going up the arm.
function paintWith(code, below) {
  return (shader) => {
    Object.assign(shader.uniforms, {
      uDark: { value: DARK },
      uPale: { value: PALE },
      uBelow: { value: below },
      uTime: clock,
    })
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vSpot;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvSpot = position;')
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\n${HEAD}`)
      .replace('#include <color_fragment>', `#include <color_fragment>\n${code}`)
  }
}

const LOST = 'diffuseColor.rgb = mix(diffuseColor.rgb, uDark, 0.94);'
const STRIPES = 'diffuseColor.rgb = fract((vSpot.y + 0.4 * vSpot.x) * 130.0) < 0.5 ? uDark : uPale;'
// Healthy muscles: their own colors, but lighter, so the injured parts stand out.
const SOFT_RED = 'diffuseColor.rgb = mix(diffuseColor.rgb, uPale, 0.1) * vec3(1.45, 1.1, 1.1);'
export const SOFT = { key: 'soft', patch: paintWith(SOFT_RED, EVERYWHERE) }
// Below the injury: black with pale gaps, so it can be seen on dark muscles too.
// Above it: small lights that run down toward the hand.
const NERVE = /* glsl */ `
  if (vSpot.y < uBelow) {
    diffuseColor.rgb = fract((vSpot.y + 0.6 * vSpot.x) * 160.0) < 0.72 ? vec3(0.0) : uPale;
  } else {
    float light = fract(vSpot.y * 14.0 + uTime * 0.7);
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(1.0), smoothstep(0.78, 0.9, light) * (1.0 - smoothstep(0.92, 1.0, light)));
  }`

// Colors the skin that no longer feels. Each point of the skin holds the number of its nerve.
function numbSkin(numb, pores) {
  const on = [0, ...SKIN_NERVES.map((n) => (numb.has(n) ? 1 : 0))]
  return (shader) => {
    skinSurface(pores).onBeforeCompile(shader)
    Object.assign(shader.uniforms, { uNumb: { value: on }, uTint: { value: NUMB }, uDot: { value: NUMB_DOT } })
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\nattribute float nerve;\nuniform float uNumb[${on.length}];\nvarying float vNumb;`)
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvNumb = uNumb[int(nerve + 0.5)];')
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying float vNumb;\nuniform vec3 uTint;\nuniform vec3 uDot;')
      .replace(
        '#include <color_fragment>',
        /* glsl */ `#include <color_fragment>
        if (vNumb > 0.5) {
          vec2 cell = vSkin.xy * 230.0;
          cell.x += 0.5 * mod(floor(cell.y), 2.0);
          float dot_ = 1.0 - smoothstep(0.2, 0.28, length(fract(cell) - 0.5));
          diffuseColor.rgb = mix(mix(diffuseColor.rgb, uTint, 0.8), uDot, 0.8 * dot_);
        }`,
      )
  }
}

// What one point gets inside the marked place. Outside it, the part keeps its own color.
const INSIDE = {
  lost: LOST,
  noflow: LOST,
  partly: STRIPES,
  lowflow: STRIPES,
  sore: 'diffuseColor.rgb = mix(diffuseColor.rgb, uSore, 0.8);',
  band: 'diffuseColor.rgb = uBand;',
  silent: 'diffuseColor.rgb = fract((vSpot.y + 0.6 * vSpot.x) * 160.0) < 0.72 ? vec3(0.0) : uPale;', // a nerve on a dark muscle
  pale: 'diffuseColor = vec4(uPale, 0.35);',
  paleMuscle: `${SOFT_RED} diffuseColor.a = 0.4;`, // healthy muscles are soft red
  // Around a lung: the pleura, which is hardly visible when it is healthy.
  air: `vec2 cell = vSpot.xy * 150.0; cell.x += 0.5 * mod(floor(cell.y), 2.0);
    float bubble = 1.0 - smoothstep(0.2, 0.28, length(fract(cell) - 0.5));
    diffuseColor = vec4(mix(vec3(0.16, 0.62, 0.78), vec3(1.0), bubble), 0.3 + 0.4 * bubble);`,
  blood: 'diffuseColor = vec4(0.42, 0.003, 0.02, 0.86);',
  fluid: 'diffuseColor = vec4(0.66, 0.42, 0.04, 0.8);',
}
const LIGHTS = /* glsl */ `
  float light = fract(vSpot.y * 14.0 + uTime * 0.7);
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(1.0), smoothstep(0.78, 0.9, light) * (1.0 - smoothstep(0.92, 1.0, light)));`

const HALF = { left: 1, right: -1 }

// Marks a part, or a place on it: { fingers, thumbSide, above, below }, see fingers.js.
// half: left or right, for a part that is on both sides of the body. ball: [x, y, z, radius] in millimetres.
// rest: the sign for what is left of it on the same fingers.
function markPlace({ sign, rest, fingers, thumbSide, half, ball = [0, 0, 0, 1e6], slope = 0, above = -EVERYWHERE, below = EVERYWHERE }, muscle = false) {
  const lit = ['flow', 'lowflow', 'noflow'].includes(sign)
  const paint = paintWith(`${lit ? LIGHTS : ''}
    int code = int(vFinger + 0.5);
    bool here = uFingers[0] > 0.5 || (uFingers[code / 2] > 0.5 && (uSide < -0.5 || abs(uSide - float(code % 2)) < 0.5));
    here = here && vSpot.x * uHalf >= 0.0;
    float high = vSpot.y + uSlope * vSpot.z;
    if (here && high >= uAbove && high <= uBelow && distance(vSpot * 1000.0, uBall.xyz) <= uBall.w) { ${INSIDE[sign] ?? ''} }
    else if (here${rest === 'pale' ? ' || true' : ''}) { ${INSIDE[muscle && rest === 'pale' ? 'paleMuscle' : rest] ?? ''} }`, below)
  return {
    key: `place-${sign}-${rest}-${muscle}`,
    seeThrough: rest === 'pale',
    patch: (shader) => {
      paint(shader)
      Object.assign(shader.uniforms, {
        uFingers: { value: [0, 1, 2, 3, 4, 5].map((n) => (fingers ? fingers.includes(n) : n === 0) ? 1 : 0) },
        uSide: { value: thumbSide === undefined ? -1 : Number(thumbSide) },
        uAbove: { value: above },
        uHalf: { value: HALF[half] ?? 0 },
        uSlope: { value: slope },
        uBall: { value: new Vector4(...ball) },
        uSore: { value: SORE },
        uBand: { value: BAND },
      })
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nattribute float finger;\nflat varying float vFinger;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvFinger = finger;')
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <common>',
        '#include <common>\nflat varying float vFinger;\nuniform float uFingers[6];\nuniform float uSide;\nuniform float uAbove;\nuniform float uHalf;\nuniform float uSlope;\nuniform vec4 uBall;\nuniform vec3 uSore;\nuniform vec3 uBand;',
      )
    },
  }
}

// A jagged dark line where a bone is broken: planes through the bone, in millimetres. half: only on that side of the body.
// within: only this far from its spot.
function breakLines(lines) {
  const code = `
    vec3 mm = vSpot * 1000.0;
    float jag = 1.1 * (abs(fract((mm.x + mm.z) * 0.22) - 0.5) + abs(fract((mm.x - mm.z) * 0.37) - 0.5));
    for (int i = 0; i < ${lines.length}; i++) {
      float off = abs(dot(mm - uAt[i], uNormal[i]) + jag - 0.55);
      if (mm.x * uHalf[i] >= 0.0 && mm.y >= uAboveMm[i] && mm.y <= uBelowMm[i] && distance(mm, uAt[i]) <= uWithin[i]) diffuseColor.rgb = mix(vec3(0.05, 0.0, 0.0), diffuseColor.rgb, smoothstep(0.45, 0.8, off));
    }`
  const paint = paintWith(code, EVERYWHERE)
  return {
    key: `break-${lines.length}`,
    patch: (shader) => {
      paint(shader)
      Object.assign(shader.uniforms, {
        uAt: { value: lines.map((l) => new Vector3(...l.at)) },
        uNormal: { value: lines.map((l) => new Vector3(...l.normal).normalize()) },
        uAboveMm: { value: lines.map((l) => l.above ?? -10 * EVERYWHERE) },
        uBelowMm: { value: lines.map((l) => l.below ?? 10 * EVERYWHERE) },
        uHalf: { value: lines.map((l) => HALF[l.half] ?? 0) },
        uWithin: { value: lines.map((l) => l.within ?? 10 * EVERYWHERE) },
      })
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <common>',
        `#include <common>\nuniform vec3 uAt[${lines.length}];\nuniform vec3 uNormal[${lines.length}];\nuniform float uAboveMm[${lines.length}];\nuniform float uBelowMm[${lines.length}];\nuniform float uHalf[${lines.length}];\nuniform float uWithin[${lines.length}];`,
      )
    },
  }
}

// How one part looks with this injury, or null if it has no sign. mesh and bones: to find the fingers.
// pores: fine skin, see settings/quality.js.
export function lookOf(injury, layerId, id, mesh, bones, pores) {
  if (layerId === 'skin') return { key: pores ? 'numb' : 'numb-plain', patch: numbSkin(injury.numb, pores) }
  const hit = injury.signs.get(id)
  if (hit?.lines) return breakLines(hit.lines)
  if (hit && injury.type !== 'nerve' && hit.sign !== 'signal') {
    if (hit.fingers || !mesh.geometry.attributes.finger) markFingers(mesh.geometry, bones, Boolean(hit.fingers))
    return markPlace(hit, layerId === 'muscles')
  }
  switch (hit?.sign) {
    case 'lost':
      return { key: 'lost', patch: paintWith(LOST, EVERYWHERE) }
    case 'partly':
      return { key: 'partly', patch: paintWith(STRIPES, EVERYWHERE) }
    case 'cut':
      return { key: 'nerve', patch: paintWith(NERVE, hit.y) }
    case 'silent':
      return { key: 'nerve', patch: paintWith(NERVE, EVERYWHERE) }
    case 'signal':
      return { key: 'nerve', patch: paintWith(NERVE, -EVERYWHERE) }
    default:
      return null
  }
}

// The middle of each strand of a part at one height: where its outline crosses that height.
// With place and bones: only on those fingers, see fingers.js.
export function strandsAt({ geometry }, y, place, bones) {
  const { position } = geometry.attributes
  const at = (i) => (geometry.index ? geometry.index.getX(i) : i)
  const count = geometry.index?.count ?? position.count
  const a = new Vector3()
  const b = new Vector3()
  const strands = []
  for (let i = 0; i < count; i++) {
    a.fromBufferAttribute(position, at(i))
    b.fromBufferAttribute(position, at(i % 3 === 2 ? i - 2 : i + 1))
    if (a.y > y === b.y > y) continue
    const point = a.clone().lerp(b, (y - a.y) / (b.y - a.y))
    const near = strands.find((s) => s.sum.clone().divideScalar(s.n).distanceTo(point) < 0.005)
    if (near) {
      near.sum.add(point)
      near.n++
    } else strands.push({ sum: point, n: 1 })
  }
  const middles = strands.map((s) => s.sum.divideScalar(s.n))
  if (!place?.fingers) return middles
  const lines = fingerLines(bones)
  return middles.filter((m) => inRegion(m, place, lines))
}

const raycaster = new Raycaster()
raycaster.firstHitOnly = true
const middleOf = (points) => {
  const middle = points.reduce((sum, p) => sum.add(p), new Vector3()).divideScalar(points.length)
  return points.reduce((best, p) => (p.distanceToSquared(middle) < best.distanceToSquared(middle) ? p : best))
}

// A spot in the middle of what can be seen of these parts from the palm and from the back.
// Null for a side from which almost nothing can be seen. solid: the parts that can cover them.
export function visibleSpots(meshes, solid) {
  const found = { palm: [], back: [] }
  for (const mesh of meshes) {
    const { position } = mesh.geometry.attributes
    const step = Math.max(1, Math.floor(position.count / Math.max(12, 60 / meshes.length)))
    for (let i = 0; i < position.count; i += step) {
      const point = new Vector3().fromBufferAttribute(position, i)
      for (const [side, z] of [['palm', 1], ['back', -1]]) {
        raycaster.set(point.clone().setZ(point.z + z), new Vector3(0, 0, -z))
        const hit = raycaster.intersectObjects(solid, false)[0]
        if (!hit || hit.distance > 0.9995) found[side].push(point)
      }
    }
  }
  return bothSides(found)
}

// The same for the skin that these nerves feel.
export function numbSpots(meshes, numb) {
  const numbers = new Set([...numb].map((n) => SKIN_NERVES.indexOf(n) + 1))
  const found = { palm: [], back: [] }
  for (const { geometry } of meshes) {
    const { position, normal, nerve } = geometry.attributes
    for (let i = 0; i < position.count; i += 5) {
      if (!numbers.has(nerve.getX(i)) || Math.abs(normal.getZ(i)) < 0.4) continue
      found[normal.getZ(i) > 0 ? 'palm' : 'back'].push(new Vector3().fromBufferAttribute(position, i))
    }
  }
  return bothSides(found)
}

function bothSides({ palm, back }) {
  const least = Math.max(1, (palm.length + back.length) * 0.12)
  return {
    palm: palm.length >= least ? middleOf(palm) : null,
    back: back.length >= least ? middleOf(back) : null,
  }
}
