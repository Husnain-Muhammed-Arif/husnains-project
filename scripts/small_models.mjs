// Makes the small copy of a model file that goes online, about a quarter of the size.
// The exact file stays in public/models: Blender and all scripts use that one. vite.config.js makes the small one.
// Nothing is thinned or reshaped:
//   points: rounded to steps of 1/262144 metre, so none moves by more than 0.002 mm in each direction. The step is the
//     same for every part, so skin areas and vessels that meet without a gap still do.
//   directions (for the light): rounded to steps of 1/1024.
//   colors and the numbers of the heads: exactly the same.
//   the order of points and triangles in the list changes, because neighbours next to each other pack better.
// Then it is packed as EXT_meshopt_compression, which the app can unpack already (three.js, drei).
import { MeshoptEncoder } from 'meshoptimizer'
import { Triangle, Vector3 } from 'three'

await MeshoptEncoder.ready
export const POINT = 18, DIRECTION = 10 // steps: 1 / 2^18 and 1 / 2^10
const SIZE = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }
const LIST = { 5121: Uint8Array, 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array }

function readGlb(file) {
  const length = file.readUInt32LE(12)
  return { model: JSON.parse(file.subarray(20, 20 + length)), bin: file.subarray(28 + length) }
}
const padded = (bytes, fill = 0) => Buffer.concat([bytes, Buffer.alloc((4 - (bytes.length % 4)) % 4, fill)])

export function small(file) {
  const { model, bin } = readGlb(file)
  const listOf = (id) => {
    const a = model.accessors[id]
    const view = model.bufferViews[a.bufferView]
    const Type = LIST[a.componentType]
    if (a.byteOffset || view.byteStride || view.extensions) throw new Error('Not a file from our own scripts')
    const start = view.byteOffset ?? 0
    return new Type(Uint8Array.from(bin.subarray(start, start + a.count * SIZE[a.type] * Type.BYTES_PER_ELEMENT)).buffer)
  }
  const bufferViews = [], accessors = [], parts = []
  let packed = 0, open = 0
  // form: the accessor. list: its numbers, as the filter wants them.
  const add = (form, list, mode, filter) => {
    const bytes = new Uint8Array(list.buffer)
    const byteStride = bytes.length / form.count
    const data = Buffer.from(MeshoptEncoder.encodeGltfBuffer(bytes, form.count, byteStride, mode, 0))
    bufferViews.push({
      buffer: 1, byteOffset: open, byteLength: bytes.length, ...(mode === 'ATTRIBUTES' ? { byteStride, target: 34962 } : { target: 34963 }),
      extensions: { EXT_meshopt_compression: { buffer: 0, byteOffset: packed, byteLength: data.length, byteStride, count: form.count, mode, ...(filter && { filter }) } },
    })
    parts.push(padded(data))
    packed += parts.at(-1).length
    open += Math.ceil(bytes.length / 4) * 4
    return accessors.push({ ...form, bufferView: bufferViews.length - 1 }) - 1
  }

  const corners = [new Vector3(), new Vector3(), new Vector3()], spot = new Vector3()
  const primitive = ({ attributes, indices, ...rest }) => {
    if (rest.mode !== undefined && rest.mode !== 4) throw new Error('Only triangles')
    const count = model.accessors[attributes.POSITION].count
    const lists = Object.fromEntries(Object.entries(attributes).map(([name, id]) => [name, listOf(id)]))
    const steps = { POSITION: 2 ** POINT, NORMAL: 2 ** DIRECTION }
    for (const [name, step] of Object.entries(steps)) lists[name] = Int32Array.from(lists[name], (v) => Math.round(v * step))
    // A triangle that has become a line is left out: it has no surface, and a tap on it would crash the app.
    const index = Uint32Array.from(listOf(indices)).filter((_, i, all) => {
      const at = i - (i % 3)
      corners.forEach((c, k) => c.fromArray(lists.POSITION, all[at + k] * 3).divideScalar(steps.POSITION))
      return Triangle.getBarycoord(corners[0], ...corners, spot) !== null
    })
    const [place, used] = MeshoptEncoder.reorderMesh(index, true, true)
    const inOrder = (list) => {
      const each = list.length / count
      const next = new list.constructor(used * each)
      place.forEach((to, from) => to !== 0xffffffff && next.set(list.subarray(from * each, (from + 1) * each), to * each))
      return next
    }
    return {
      ...rest,
      attributes: Object.fromEntries(Object.entries(lists).map(([name, list]) => {
        const form = { ...model.accessors[attributes[name]], count: used }
        const own = inOrder(list)
        if (!steps[name]) return [name, add(form, own, 'ATTRIBUTES')]
        if (form.min) for (const [side, best] of [['min', Math.min], ['max', Math.max]])
          form[side] = [0, 1, 2].map((k) => own.reduce((m, v, i) => (i % 3 === k ? best(m, v) : m), own[k]) / steps[name])
        // The form of the filter EXPONENTIAL: a whole number of 24 bits, and the power of two it is multiplied by.
        const power = -Math.log2(steps[name])
        return [name, add(form, own.map((v) => (power << 24) | (v & 0xffffff)), 'ATTRIBUTES', 'EXPONENTIAL')]
      })),
      indices: add({ componentType: used > 65535 ? 5125 : 5123, count: index.length, type: 'SCALAR' }, used > 65535 ? index : Uint16Array.from(index), 'TRIANGLES'),
    }
  }
  const meshes = model.meshes.map((m) => ({ ...m, primitives: m.primitives.map(primitive) }))
  const name = 'EXT_meshopt_compression'
  const out = { ...model, meshes, accessors, bufferViews, extensionsUsed: [name], extensionsRequired: [name], buffers: [{ byteLength: packed }, { byteLength: open, extensions: { [name]: { fallback: true } } }] }
  const json = padded(Buffer.from(JSON.stringify(out)), 32)
  const head = Buffer.alloc(20), middle = Buffer.alloc(8)
  head.write('glTF')
  head.writeUInt32LE(2, 4)
  head.writeUInt32LE(28 + json.length + packed, 8)
  head.writeUInt32LE(json.length, 12)
  head.write('JSON', 16)
  middle.writeUInt32LE(packed)
  middle.write('BIN\0', 4)
  return Buffer.concat([head, json, middle, ...parts])
}
