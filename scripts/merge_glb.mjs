// Put newly exported parts into a model file, so that only what changed has to be exported again.
// A part that is in the file already is replaced. Everything else stays exactly the same.
// node scripts/merge_glb.mjs <model file> <file with the new parts>
import { readFileSync, writeFileSync } from 'node:fs'

const [into, from] = process.argv.slice(2)
const read = (file) => {
  const glb = readFileSync(file)
  const length = glb.readUInt32LE(12)
  const model = JSON.parse(glb.subarray(20, 20 + length))
  return { model, bin: glb.subarray(28 + length) }
}
const [old, fresh] = [read(into), read(from)]
const key = (node) => `${node.extras.partId} ${node.extras.alone ?? ''}`
const replaced = new Set(fresh.model.nodes.map(key))
const nodes = [...old.model.nodes.filter((n) => !replaced.has(key(n))).map((n) => [old, n]), ...fresh.model.nodes.map((n) => [fresh, n])]

const out = { asset: old.model.asset, scene: 0, scenes: [{ ...old.model.scenes[0], nodes: nodes.map((_, i) => i) }], nodes: [], meshes: [], accessors: [], bufferViews: [] }
const bytes = []
let size = 0
for (const [{ model, bin }, node] of nodes) {
  const copy = (id) => {
    const accessor = model.accessors[id]
    const view = model.bufferViews[accessor.bufferView]
    const start = view.byteOffset ?? 0
    const own = Buffer.concat([bin.subarray(start, start + view.byteLength), Buffer.alloc((4 - (view.byteLength % 4)) % 4)])
    out.bufferViews.push({ ...view, buffer: 0, byteOffset: size })
    bytes.push(own)
    size += own.length
    return out.accessors.push({ ...accessor, bufferView: out.bufferViews.length - 1 }) - 1
  }
  const mesh = model.meshes[node.mesh]
  const primitives = mesh.primitives.map((p) => ({
    ...p,
    attributes: Object.fromEntries(Object.entries(p.attributes).map(([name, id]) => [name, copy(id)])),
    indices: copy(p.indices),
  }))
  out.nodes.push({ ...node, mesh: out.meshes.push({ ...mesh, primitives }) - 1 })
}
out.buffers = [{ byteLength: size }]
const text = Buffer.from(JSON.stringify(out))
const json = Buffer.concat([text, Buffer.alloc((4 - (text.length % 4)) % 4, 32)])
const head = Buffer.alloc(20)
head.write('glTF')
head.writeUInt32LE(2, 4)
head.writeUInt32LE(28 + json.length + size, 8)
head.writeUInt32LE(json.length, 12)
head.write('JSON', 16)
const middle = Buffer.alloc(8)
middle.writeUInt32LE(size)
middle.write('BIN\0', 4)
writeFileSync(into, Buffer.concat([head, json, middle, ...bytes]))
console.log(into, nodes.length, 'shapes, new:', [...replaced].join(', '))
