import { BufferAttribute, Vector3 } from 'three'

// Several tendons, sheaths and arteries are one part for all fingers. This finds out to which finger
// each point belongs, so an injury can be shown on one finger only.

const chain = (n) => [`metacarpal-${n}`, `proximal-phalanx-${n}`, ...(n > 1 ? [`middle-phalanx-${n}`] : []), `distal-phalanx-${n}`]

// The middle of the upper and of the lower end of a bone. The fingers point down (y).
function endsOf({ geometry }) {
  geometry.computeBoundingBox()
  const { min, max } = geometry.boundingBox
  const { position } = geometry.attributes
  const margin = (max.y - min.y) * 0.15
  const ends = [new Vector3(), new Vector3()]
  const count = [0, 0]
  const point = new Vector3()
  for (let i = 0; i < position.count; i++) {
    point.fromBufferAttribute(position, i)
    const end = point.y > max.y - margin ? 0 : point.y < min.y + margin ? 1 : -1
    if (end < 0) continue
    ends[end].add(point)
    count[end]++
  }
  return ends.map((e, i) => e.divideScalar(count[i]))
}

// For each finger, a line through the middle of its bones, from the wrist to the tip.
export function fingerLines(bones) {
  return [1, 2, 3, 4, 5].map((n) => {
    const ends = chain(n).map((id) => endsOf(bones.find((b) => b.userData.partId === id)))
    const joints = ends.slice(1).map(([top], i) => top.clone().add(ends[i][1]).divideScalar(2))
    return [ends[0][0], ...joints, ends.at(-1)[1]]
  })
}

const along = new Vector3()
const from = new Vector3()

// { finger: 1 to 5, thumbSide }: the nearest finger, and whether the point is on the side of the thumb.
// For the thumb itself, thumbSide means the outer side.
export function fingerAt(point, lines) {
  let best = Infinity
  let found = null
  lines.forEach((line, f) => {
    for (let i = 0; i + 1 < line.length; i++) {
      along.subVectors(line[i + 1], line[i])
      from.subVectors(point, line[i])
      const t = Math.min(Math.max(from.dot(along) / along.lengthSq(), 0), 1)
      from.addScaledVector(along, -t)
      if (from.lengthSq() >= best) continue
      best = from.lengthSq()
      found = { finger: f + 1, thumbSide: along.x * from.y - along.y * from.x > 0 }
    }
  })
  return found
}

// Is this point on one of these fingers, and on that side of it? Without thumbSide: on either side.
export function inRegion(point, { fingers, thumbSide }, lines) {
  const at = fingerAt(point, lines)
  return fingers.includes(at.finger) && (thumbSide === undefined || at.thumbSide === thumbSide)
}

// Stores the finger of each point with the model: finger times 2, plus 1 on the side of the thumb.
// needed: false for an injury that is not about fingers. Then the bones of the hand may not even be open.
export function markFingers(geometry, bones, needed = true) {
  if (geometry.attributes.finger && (!needed || !geometry.userData.noFingers)) return
  geometry.userData.noFingers = !needed
  if (!needed) {
    geometry.setAttribute('finger', new BufferAttribute(new Float32Array(geometry.attributes.position.count), 1))
    return
  }
  const lines = fingerLines(bones)
  const { position } = geometry.attributes
  const point = new Vector3()
  const codes = Float32Array.from({ length: position.count }, (_, i) => {
    const { finger, thumbSide } = fingerAt(point.fromBufferAttribute(position, i), lines)
    return finger * 2 + (thumbSide ? 1 : 0)
  })
  geometry.setAttribute('finger', new BufferAttribute(codes, 1))
}
