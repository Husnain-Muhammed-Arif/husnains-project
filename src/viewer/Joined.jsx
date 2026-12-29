import { useLayoutEffect } from 'react'
import { BufferAttribute, BufferGeometry, Color } from 'three'
import { acrossX, isTurned } from './mirror.js'

// A whole arm has more than 100 vessels and nerves. Drawing them one by one is slow on a phone, so those that look
// the same are drawn as one shape. Each one is still in the scene to be tapped, on a level the camera does not see.
export const DRAWN = 1 // for layers.mask: seen by the camera
export const ONLY_TAPPED = 2 // not seen, but a tap finds it
export const BOTH = 3 // for what searches the scene

const shapes = new WeakMap() // for each list of parts

// All parts in one shape. Which of them are drawn is decided by the triangles in its index.
function shapeOf(all, layerColor) {
  if (shapes.has(all)) return shapes.get(all)
  const count = all.reduce((sum, m) => sum + m.geometry.attributes.position.count, 0)
  const place = { position: new Float32Array(count * 3), normal: new Float32Array(count * 3), color: new Float32Array(count * 3) }
  const triangles = new Map()
  const plain = new Color(layerColor).toArray()
  let start = 0
  let length = 0
  for (const mesh of all) {
    const { index, attributes } = mesh.geometry
    const turned = isTurned(mesh) // of the right arm
    const points = attributes.position.count
    for (const [name, to] of Object.entries(place)) {
      for (let i = 0; i < points; i++) {
        for (let c = 0; c < 3; c++) to[(start + i) * 3 + c] = attributes[name]?.getComponent(i, c) ?? plain[c]
      }
    }
    for (let i = start * 3; turned && i < (start + points) * 3; i += 3) {
      place.position[i] = acrossX(place.position[i])
      place.normal[i] = -place.normal[i]
    }
    // Turned over, the corners of each triangle go the other way round.
    const corner = (i) => (turned ? i - (i % 3) + ((3 - (i % 3)) % 3) : i)
    triangles.set(mesh.uuid, Uint32Array.from({ length: index.count }, (_, i) => index.getX(corner(i)) + start))
    start += points
    length += index.count
  }
  const geometry = new BufferGeometry()
  for (const [name, values] of Object.entries(place)) geometry.setAttribute(name, new BufferAttribute(values, 3))
  geometry.setIndex(new BufferAttribute(new Uint32Array(length), 1))
  geometry.computeBoundingSphere()
  const shape = { geometry, triangles }
  shapes.set(all, shape)
  all[0]?.geometry.addEventListener('dispose', () => geometry.dispose()) // the region is no longer in use
  return shape
}

const cannotTap = () => null

// all: every part of the layer. meshes: those to draw here.
export default function Joined({ all, meshes, color, roughness, faded, dim, opacity }) {
  const { geometry, triangles } = shapeOf(all, color)
  const wanted = meshes.map((m) => m.uuid).join()
  useLayoutEffect(() => {
    let length = 0
    for (const id of wanted.split(',')) {
      const own = triangles.get(id)
      if (!own) continue
      geometry.index.array.set(own, length)
      length += own.length
    }
    geometry.index.needsUpdate = true
    geometry.setDrawRange(0, length)
  }, [geometry, triangles, wanted])
  const seeThrough = faded || dim
  return (
    <mesh name="joined" geometry={geometry} castShadow={!seeThrough} receiveShadow={!faded} renderOrder={seeThrough ? 1 : 0} raycast={cannotTap}>
      <meshStandardMaterial key={`${faded}-${dim}`} vertexColors roughness={roughness} transparent={seeThrough} opacity={opacity} />
    </mesh>
  )
}
