import { BufferAttribute, BufferGeometry, Mesh, Vector3 } from 'three'
import { headsOf, partById, wholeOf } from '../data/parts.js'
import { isTurned, placedLike } from './mirror.js'
import { indexed } from './tapIndex.js'

// The heads of a muscle are one shape in the file, which keeps drawing quick. Each point knows which head it
// belongs to. Only when a student selects or hides a head, the shape is taken apart. No point is moved.

// numbers: for each point the number of its head, from 1.
export function markHeads({ geometry, userData }) {
  const color = geometry.attributes.color
  if (!headsOf(userData.partId).length || !color) return
  geometry.userData.heads = Uint8Array.from({ length: color.count }, (_, i) => Math.round(color.getY(i) * 10))
}

// The head under a tap. Undefined for a part without heads.
export function headAt({ geometry, userData }, face) {
  const number = geometry.userData.heads?.[face?.a]
  return headsOf(userData.partId).find((h) => h.number === number)?.id
}

const made = new WeakMap() // the pieces of each shape, by the heads in them

// A new shape with only these heads of a muscle.
export function pieceOf(mesh, heads) {
  if (!made.has(mesh)) made.set(mesh, new Map())
  const pieces = made.get(mesh)
  const key = heads.map((h) => h.id).join()
  if (pieces.has(key)) return pieces.get(key)

  const { index, attributes, userData } = mesh.geometry
  const wanted = new Set(heads.map((h) => h.number))
  const place = new Int32Array(userData.heads.length).fill(-1)
  const points = []
  const triangles = []
  for (let i = 0; i < index.count; i++) {
    const point = index.getX(i)
    if (!wanted.has(userData.heads[point])) continue
    if (place[point] < 0) place[point] = points.push(point) - 1
    triangles.push(place[point])
  }
  const geometry = new BufferGeometry()
  geometry.setIndex(triangles)
  for (const name of ['position', 'normal', 'color']) {
    const all = attributes[name]
    const own = new Float32Array(points.length * 3)
    points.forEach((point, i) => {
      for (let c = 0; c < 3; c++) own[i * 3 + c] = all.getComponent(point, c)
    })
    geometry.setAttribute(name, new BufferAttribute(own, 3))
  }
  geometry.userData.heads = Uint8Array.from(points, (point) => userData.heads[point])
  indexed(geometry)
  const piece = placedLike(new Mesh(geometry), mesh)
  piece.userData = { ...mesh.userData }
  pieces.set(key, piece)
  return piece
}

// The pieces of a nerve or vessel that runs through two regions, as one shape. Only for aiming the camera.
function together(meshes) {
  const [first] = meshes
  const key = meshes.map((m) => m.uuid).join()
  if (!made.has(first)) made.set(first, new Map())
  const all = made.get(first)
  if (!all.has(key)) {
    const point = new Vector3()
    const points = meshes.flatMap((m) => {
      const { index, attributes } = m.geometry
      // On the right side the corners go the other way round, so the outside stays the outside.
      const order = isTurned(m) ? [0, 2, 1] : [0, 1, 2]
      return Array.from({ length: index.count }, (_, i) => point.fromBufferAttribute(attributes.position, index.getX(i - (i % 3) + order[i % 3])).applyMatrix4(m.matrixWorld).toArray()).flat()
    })
    const geometry = new BufferGeometry()
    geometry.setAttribute('position', new BufferAttribute(new Float32Array(points), 3))
    geometry.setIndex(Array.from({ length: points.length / 3 }, (_, i) => i))
    indexed(geometry)
    const mesh = new Mesh(geometry)
    mesh.userData = { ...first.userData, long: true }
    all.set(key, mesh)
  }
  return all.get(key)
}

// The shape of a part or of one head.
export function findShape(meshes, id) {
  const found = [...new Set(meshes.filter((m) => m.userData.partId === wholeOf(id)))]
  const mesh = found.length > 1 ? together(found) : found[0]
  const part = partById.get(id)
  return mesh && part.whole ? pieceOf(mesh, [part]) : mesh
}

// What to draw of this mesh: [{ mesh, selected, head }]. With a selected head it is drawn apart from the rest.
// alone: the layer or the whole muscle is hidden, so only the selected head is shown.
export function piecesToDraw(mesh, selectedId, hiddenParts, alone) {
  const id = mesh.userData.partId
  const heads = headsOf(id)
  const picked = heads.find((h) => h.id === selectedId)
  const selected = id === selectedId
  const rest = heads.filter((h) => h !== picked && !hiddenParts.has(h.id))
  // Everything is there, or all of it was hidden and the student asks for the whole muscle.
  if (rest.length === heads.length || (selected && !rest.length)) return [{ mesh, selected }]
  return [
    ...(rest.length && !(picked && alone) ? [{ mesh: pieceOf(mesh, rest), selected }] : []),
    ...(picked ? [{ mesh: pieceOf(mesh, [picked]), selected: true, head: picked.id }] : []),
  ]
}

// The selected part, when it glows through what lies in front of it. A tap there is meant for that part, not for the wall.
export const glowing = (e) => e.intersections.find((hit) => hit.object.userData.glowing)
