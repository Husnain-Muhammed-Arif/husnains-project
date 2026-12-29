import { BufferAttribute, BufferGeometry } from 'three'
import { modelFile } from './modelFile.js'
import { colored } from './models.js'

// The shoulder, trunk and right arm behind the home screen: one light shape for each layer, made by scripts/make_home_model.py.
// The left hand is shown with its own files, so the zoom into it has no change on the way.
export const LIGHT = ['left-upper-arm', 'chest', 'abdomen', 'back', 'pelvis', 'right-upper-arm', 'right-hand']

// The form of a file is explained in the script.
export function readHome(file, layer) {
  const length = new DataView(file).getUint32(0, true)
  const { low, high, parts, regions } = JSON.parse(new TextDecoder().decode(new Uint8Array(file, 4, length)))
  let at = 4 + length
  const next = (Type, count) => {
    const list = new Type(file, at, count)
    at += Math.ceil(list.byteLength / 4) * 4
    return list
  }
  return new Map(
    regions.map(({ id, points, triangles }) => {
      const place = next(Uint16Array, points * 3)
      const direction = next(Int8Array, points * 3)
      const weight = next(Uint8Array, points)
      const index = next(Uint16Array, triangles * 3)
      const position = Float32Array.from(place, (v, i) => low[i % 3] + (v / 65535) * (high[i % 3] - low[i % 3]))
      const geometry = new BufferGeometry()
      geometry.setAttribute('position', new BufferAttribute(position, 3))
      geometry.setAttribute('normal', new BufferAttribute(direction, 3, true))
      geometry.setAttribute('color', new BufferAttribute(colored(layer, points, (i) => weight[i] / 255, (i) => parts[weight[i]]), 3))
      geometry.setIndex(new BufferAttribute(index, 1))
      return [id, geometry]
    }),
  )
}

const files = {}
// For React's use(): the same promise every time.
export const loadHome = (layer) =>
  (files[layer] ??= fetch(modelFile(`home/${layer}.bin`))
    .then((r) => {
      if (!r.ok) throw new Error(`No model for the home screen: ${r.status}`)
      return r.arrayBuffer()
    })
    .then((file) => readHome(file, layer)))
