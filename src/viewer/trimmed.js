import { BufferAttribute, BufferGeometry, Mesh } from 'three'
import { acrossX, isTurned, placedLike } from './mirror.js'
import { indexed } from './tapIndex.js'

// An organ that is shown alone keeps only the start of its great vessels: the rest would hide it. The shapes are cut
// straight at the sides of a box. Nothing is moved.
// box: [[left, right], [bottom, top], [back, front]], in millimetres as in the model files.

// The part of a polygon on one side of a plane. Each point is a list of numbers, of which `at` is compared.
function clip(points, at, limit, sign) {
  const out = []
  points.forEach((p, i) => {
    const q = points[(i + 1) % points.length]
    const a = (p[at] - limit) * sign
    const b = (q[at] - limit) * sign
    if (a >= 0) out.push(p)
    if (a >= 0 !== b >= 0) out.push(p.map((v, k) => v + ((q[k] - v) * a) / (a - b)))
  })
  return out
}

// A branch that comes back into the box would float there by itself. So only the large pieces stay.
function withoutSpecks(triangles, count) {
  const root = Int32Array.from({ length: count }, (_, i) => i)
  const top = (i) => {
    while (root[i] !== i) i = root[i] = root[root[i]]
    return i
  }
  for (let t = 0; t < triangles.length; t += 3) {
    root[top(triangles[t + 1])] = top(triangles[t])
    root[top(triangles[t + 2])] = top(triangles[t])
  }
  const sizes = new Map()
  for (let t = 0; t < triangles.length; t += 3) sizes.set(top(triangles[t]), (sizes.get(top(triangles[t])) ?? 0) + 1)
  const least = Math.max(...sizes.values()) / 5
  return triangles.filter((_, i) => sizes.get(top(triangles[i - (i % 3)])) >= least)
}

const withKey = (point) => [point, point.join()]

export function trimmedGeometry(geometry, box) {
  const names = ['position', 'normal', 'color'].filter((n) => geometry.attributes[n])
  const { index } = geometry
  const values = []
  const triangles = []
  const place = new Map()
  const add = (point, key) => {
    if (!place.has(key)) place.set(key, values.push(point) - 1)
    return place.get(key)
  }
  // The last number of a point is its head (heads.js), so that a head can still be picked after the cut.
  const { heads } = geometry.userData
  const read = (i) => [...names.flatMap((n) => [0, 1, 2].map((c) => geometry.attributes[n].getComponent(i, c))), heads?.[i] ?? 0]
  // Most triangles are far from the sides of the box, and cutting is slow. So first see on which side each point is:
  // a bit for each side of the box that it is beyond.
  const { position } = geometry.attributes
  const beyond = Uint8Array.from({ length: position.count }, (_, i) =>
    box.reduce((bits, [low, high], axis) => {
      const v = position.getComponent(i, axis)
      return bits | (v < low / 1000 ? 1 << (axis * 2) : 0) | (v > high / 1000 ? 2 << (axis * 2) : 0)
    }, 0),
  )
  const whole = new Map() // points that are used as they are
  const keep = (i) => {
    if (!whole.has(i)) whole.set(i, add(...withKey(read(i))))
    return whole.get(i)
  }
  for (let t = 0; t < index.count; t += 3) {
    const ids = [0, 1, 2].map((k) => index.getX(t + k))
    const [a, b, c] = ids.map((i) => beyond[i])
    if (a & b & c) continue // all beyond the same side
    if (!(a | b | c)) {
      const three = ids.map(keep)
      if (new Set(three).size === 3) triangles.push(...three)
      continue
    }
    let shape = ids.map(read)
    for (const [axis, [low, high]] of box.entries()) {
      if (shape.length) shape = clip(shape, axis, low / 1000, 1)
      if (shape.length) shape = clip(shape, axis, high / 1000, -1)
    }
    const corners = shape.map((p) => add(...withKey(p)))
    for (let k = 2; k < corners.length; k++) {
      const three = [corners[0], corners[k - 1], corners[k]]
      if (new Set(three).size === 3) triangles.push(...three)
    }
  }
  const kept = withoutSpecks(triangles, values.length)
  const cut = new BufferGeometry()
  names.forEach((name, n) => cut.setAttribute(name, new BufferAttribute(Float32Array.from(values.flatMap((p) => p.slice(n * 3, n * 3 + 3))), 3)))
  cut.setIndex(kept)
  if (heads) cut.userData.heads = Uint8Array.from(values, (p) => Math.round(p.at(-1)))
  return cut
}

const made = new WeakMap()
// trims: { parts, box } of an organ, one or more, or nothing.
// right: the topic is shown on the right arm. The boxes are made for the left one, and so are the shapes of the arm. The
// shapes of the trunk have both sides, so there the box goes to the other one.
export function trimmed(mesh, trims, right = false) {
  const trim = trims?.find((t) => t.parts.includes(mesh.userData.partId))
  if (!trim) return mesh
  if (!made.has(mesh)) made.set(mesh, new Map())
  const own = made.get(mesh)
  const across = right && !isTurned(mesh)
  const name = across ? trim.parts : trim
  if (!own.has(name)) {
    const [[low, high], ...rest] = trim.box
    const geometry = trimmedGeometry(mesh.geometry, across ? [[high, low].map((v) => acrossX(v / 1000) * 1000), ...rest] : trim.box)
    indexed(geometry)
    mesh.geometry.addEventListener('dispose', () => geometry.dispose()) // the region is no longer in use
    const cut = placedLike(new Mesh(geometry), mesh)
    cut.userData = { ...mesh.userData }
    own.set(name, cut)
  }
  return own.get(name)
}
