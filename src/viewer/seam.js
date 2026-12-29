import { Box3, BufferGeometry, Mesh, Vector3 } from 'three'
import { acrossX, placedLike } from './mirror.js'
import { indexed } from './tapIndex.js'

// The skin of the right arm is the left one, turned over. That of the trunk is the real right side of the same body, and
// the two differ by up to a few millimetres where they meet. So the skin of the arm is laid against that of the trunk,
// and goes on a little under it. What is further from the seam moves less, and from FADE on nothing moves.
const REACH = 0.012 // metres: an edge further away than this is another edge, such as that at the elbow
const FADE = 0.025
const UNDER = 0.0008 // the edge of the arm goes on so far past that of the trunk
const DEEP = 0.0003 // and lies so far below it
const STRIP = 0.006 // what lies further under the trunk is taken away

// One whole number for each place, so points of two shapes that lie on each other have the same one.
const key = ({ x, y, z }) => ((Math.round(x * 50000) + 32768) * 131072 + Math.round(y * 50000)) * 65536 + Math.round(z * 50000) + 32768

// The points on the open edges of these shapes together, in place: { p, normal, outward }. Only those in this room.
function edgeOf(meshes, room) {
  const ids = new Map() // the number of each place
  const places = []
  const edges = new Map()
  const p = new Vector3()
  for (const { geometry: { index, attributes }, matrixWorld, scale } of meshes) {
    const own = Int32Array.from({ length: attributes.position.count }, (_, i) => {
      p.fromBufferAttribute(attributes.position, i).applyMatrix4(matrixWorld)
      if (!room.containsPoint(p)) return -1
      const name = key(p)
      if (!ids.has(name)) {
        const normal = new Vector3().fromBufferAttribute(attributes.normal, i)
        normal.x *= Math.sign(scale.x)
        ids.set(name, places.push({ p: p.clone(), normal }) - 1)
      }
      return ids.get(name)
    })
    for (let t = 0; t < index.count; t += 3) {
      const corners = [own[index.getX(t)], own[index.getX(t + 1)], own[index.getX(t + 2)]]
      if (Math.min(...corners) < 0) continue
      for (let i = 0; i < 3; i++) {
        const [a, b] = [corners[i], corners[(i + 1) % 3]]
        const name = Math.min(a, b) * 1e6 + Math.max(a, b)
        edges.set(name, edges.has(name) ? null : [a, b, corners[(i + 2) % 3]])
      }
    }
  }
  const all = new Set()
  for (const edge of edges.values()) {
    if (!edge) continue
    const [a, b, inside] = edge.map((i) => places[i])
    const outward = new Vector3().addVectors(a.p, b.p).divideScalar(2).sub(inside.p).normalize()
    for (const place of [a, b]) {
      place.outward ??= outward
      all.add(place)
    }
  }
  return [...all]
}

const local = new Vector3()
// The nearest place on these shapes, or null when it is out of reach.
function nearestOn(meshes, p, reach = REACH) {
  let best = null
  for (const { geometry, scale } of meshes) {
    local.copy(p)
    if (scale.x < 0) local.x = acrossX(local.x)
    const hit = geometry.boundsTree.closestPointToPoint(local, {}, 0, best?.distance ?? reach)
    if (!hit || hit.distance >= (best?.distance ?? reach)) continue
    best = { spot: hit.point.clone(), distance: hit.distance }
    if (scale.x < 0) best.spot.x = acrossX(best.spot.x)
  }
  return best?.spot ?? null
}
// Puts points in boxes of this size, so only those near a place have to be looked at. Gives a function: the points in
// the boxes around that place, which are all points closer than one size, and some more.
function boxed(points, size) {
  const at = (v) => Math.floor(v / size) + 512
  const boxes = new Map()
  const around = new Map() // one list for all places in the same box
  const box = (x, y, z) => (x * 1024 + y) * 1024 + z
  for (const o of points) {
    const name = box(at(o.p.x), at(o.p.y), at(o.p.z))
    if (boxes.has(name)) boxes.get(name).push(o)
    else boxes.set(name, [o])
  }
  return (p) => {
    const [x, y, z] = [at(p.x), at(p.y), at(p.z)]
    const name = box(x, y, z)
    if (!around.has(name)) {
      const list = []
      for (let i = 0; i < 27; i++) list.push(...(boxes.get(box(x + (i % 3) - 1, y + (Math.floor(i / 3) % 3) - 1, z + Math.floor(i / 9) - 1)) ?? []))
      around.set(name, list)
    }
    return around.get(name)
  }
}
const within = (points, p, far) => points.some((o) => o.p.distanceToSquared(p) < far * far)

// The shapes of the arm, laid against those of the trunk. Both are lists of meshes in place, with an index (tapIndex.js).
export function joinSkin(arm, trunk) {
  const room = new Box3()
  arm.forEach((m) => room.expandByObject(m))
  room.expandByScalar(REACH)
  // At the sides of this room the shapes seem to end too, but those points are too far away to count.
  const border = edgeOf(trunk, room.clone().expandByScalar(REACH)).filter(({ p }) => room.containsPoint(p))
  const borderNear = boxed(border, STRIP)
  const moves = []
  const add = (p, spot, normal, outward, past = 0) => moves.push({ p, move: spot.clone().sub(p).addScaledVector(normal, -DEEP).addScaledVector(outward, past) })
  for (const { p, normal, outward } of edgeOf(arm, room)) {
    const spot = nearestOn(trunk, p)
    // Beside the trunk it goes a little past the edge there. Under the trunk it only has to stay below it.
    if (spot) add(p, spot, normal, outward, within(borderNear(spot), spot, 0.0015) ? UNDER : 0)
  }
  for (const { p, normal, outward } of border) {
    const spot = nearestOn(arm, p)
    if (spot) add(spot, p, normal, outward)
  }
  const movesNear = boxed(moves, FADE)
  const seam = new Box3().setFromPoints(moves.map(({ p }) => p)).expandByScalar(FADE)
  const point = new Vector3()
  const back = new Vector3()
  return arm.map((mesh) => {
    const { geometry } = mesh
    const position = geometry.attributes.position.clone()
    const turn = Math.sign(mesh.scale.x)
    const covered = new Uint8Array(position.count)
    for (let i = 0; i < position.count; i++) {
      point.fromBufferAttribute(position, i).applyMatrix4(mesh.matrixWorld)
      if (!seam.containsPoint(point)) continue
      covered[i] = Number(!within(borderNear(point), point, STRIP) && nearestOn(trunk, point, 0.004) !== null)
      let total = 0
      let near = FADE * FADE // squared, like far
      back.set(0, 0, 0)
      for (const { p, move } of movesNear(point)) {
        const far = p.distanceToSquared(point)
        if (far >= FADE * FADE) continue
        near = Math.min(near, far)
        const weight = 1 / (far + 1e-10)
        total += weight
        back.addScaledVector(move, weight)
      }
      if (!total) continue
      const share = 1 - Math.sqrt(near) / FADE
      back.multiplyScalar((share * share * (3 - 2 * share)) / total)
      position.setXYZ(i, position.getX(i) + turn * back.x, position.getY(i) + back.y, position.getZ(i) + back.z)
    }
    const joined = new BufferGeometry()
    for (const [name, attribute] of Object.entries(geometry.attributes)) joined.setAttribute(name, name === 'position' ? position : attribute)
    const triangles = Array.from(geometry.index.array)
    joined.setIndex(triangles.filter((_, i) => ![0, 1, 2].every((k) => covered[triangles[i - (i % 3) + k]])))
    joined.userData = { ...geometry.userData }
    indexed(joined)
    const result = placedLike(new Mesh(joined, mesh.material), mesh)
    result.userData = mesh.userData
    return result
  })
}
