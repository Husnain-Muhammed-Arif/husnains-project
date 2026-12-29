import { Mesh } from 'three'

// The right arm is the left one, turned over. Its shapes are not copied: each is only placed the other way round, so it
// takes no room and no time to load. The middle of the body is the same as for the right shoulder in the files of the
// chest and back, so the two fit together.
const MIDDLE = -0.0007 // metres
export const TURNED = { 'scale-x': -1, 'position-x': 2 * MIDDLE } // for a mesh or group in React
export const acrossX = (x) => 2 * MIDDLE - x // the same place on the other side of the body

export const isTurned = (mesh) => mesh.scale.x < 0

const made = new WeakMap() // the right one of each left shape
export function mirrored(mesh, region) {
  if (!made.has(mesh)) made.set(mesh, placedLike(new Mesh(mesh.geometry), { scale: { x: -1 }, position: { x: 2 * MIDDLE } }))
  const right = made.get(mesh)
  right.userData = { ...mesh.userData, region }
  return right
}

// For a piece that is made of a shape: it stays on the side of that shape.
export function placedLike(piece, { scale, position }) {
  piece.scale.x = scale.x
  piece.position.x = position.x
  piece.updateMatrixWorld()
  return piece
}
