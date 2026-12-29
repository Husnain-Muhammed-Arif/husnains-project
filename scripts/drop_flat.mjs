// Switch off triangles without any surface in model files. A tap exactly on one would crash the app.
// They come from cutting a shape: three points on one straight line. Nothing visible changes.
// node scripts/drop_flat.mjs public/models/chest/skin.glb ...
import { readFileSync, writeFileSync } from 'node:fs'
import { Triangle, Vector3 } from 'three'

const SIZE = { 5121: Uint8Array, 5123: Uint16Array, 5125: Uint32Array }
for (const file of process.argv.slice(2)) {
  const glb = readFileSync(file)
  const length = glb.readUInt32LE(12)
  const model = JSON.parse(glb.subarray(20, 20 + length))
  const list = (id, Type, each) => {
    const a = model.accessors[id]
    const view = model.bufferViews[a.bufferView]
    if (view.byteStride && view.byteStride !== each * Type.BYTES_PER_ELEMENT) throw new Error('points are mixed with other data')
    // On the same memory as the file, so a change goes into it.
    return new Type(glb.buffer, glb.byteOffset + 28 + length + (view.byteOffset ?? 0) + (a.byteOffset ?? 0), a.count * each)
  }
  const corners = [new Vector3(), new Vector3(), new Vector3()]
  const spot = new Vector3()
  let off = 0
  for (const { primitives } of model.meshes) {
    for (const { indices, attributes } of primitives) {
      const points = list(attributes.POSITION, Float32Array, 3)
      const order = list(indices, SIZE[model.accessors[indices].componentType], 1)
      for (let i = 0; i < order.length; i += 3) {
        if (order[i] === order[i + 1] && order[i] === order[i + 2]) continue
        corners.forEach((c, k) => c.fromArray(points, order[i + k] * 3))
        if (Triangle.getBarycoord(corners[0], ...corners, spot) !== null) continue
        order[i + 1] = order[i + 2] = order[i] // three times the same point can never be hit
        off++
      }
    }
  }
  if (off > 0) writeFileSync(file, glb)
  console.log(file, off)
}
