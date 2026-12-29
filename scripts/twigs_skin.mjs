// Marks the small branches that lie just under the skin, far above the muscles, where the fat would be. The app leaves
// them out while the skin is hidden, because they would hang in the air.
// node scripts/twigs_skin.mjs <region>   Run it last, after pack_twigs.mjs and twigs_outside.mjs. Twice changes nothing.
import { readFileSync, writeFileSync } from 'node:fs'
import { BufferAttribute, BufferGeometry, Vector3 } from 'three'
import { MeshBVH } from 'three-mesh-bvh'
import { pack, unpack } from '../src/viewer/twigFile.js'

const FAR = Number(process.argv[3] ?? 0.004) // metres from the nearest muscle, bone or organ
const region = process.argv[2]
const SIZE = { 5121: Uint8Array, 5123: Uint16Array, 5125: Uint32Array }
function treeOf(regions, layers) {
  const position = []
  const index = []
  for (const name of regions) for (const layer of layers) {
    if (layer === 'organs' && !['chest', 'abdomen', 'pelvis'].includes(name)) continue
    const glb = readFileSync(`public/models/${name}/${layer}.glb`)
    const length = glb.readUInt32LE(12)
    const model = JSON.parse(glb.subarray(20, 20 + length))
    const list = (id, Type, each) => {
      const a = model.accessors[id]
      const start = glb.byteOffset + 28 + length + (model.bufferViews[a.bufferView].byteOffset ?? 0) + (a.byteOffset ?? 0)
      return new Type(glb.buffer.slice(start, start + a.count * each * Type.BYTES_PER_ELEMENT))
    }
    for (const node of model.nodes) {
      if (node.mesh === undefined) continue
      for (const { indices, attributes } of model.meshes[node.mesh].primitives) {
        const first = position.length / 3
        for (const v of list(attributes.POSITION, Float32Array, 3)) position.push(v)
        for (const v of list(indices, SIZE[model.accessors[indices].componentType], 1)) index.push(first + v)
      }
    }
  }
  const shape = new BufferGeometry()
  shape.setAttribute('position', new BufferAttribute(new Float32Array(position), 3))
  shape.setIndex(index)
  return new MeshBVH(shape, { indirect: true })
}
// Only what this region shows on its own: the chest has no arm muscles.
const body = treeOf([region], ['muscles', 'bones', 'ligaments', 'organs'])
const skin = treeOf(['left-hand', 'left-upper-arm', 'chest', 'abdomen', 'back', 'pelvis'], ['skin'])
const p = new Vector3()
const key = (q) => q.map((v) => Math.round(v * 5000)).join() // one place, within 0.2 mm

for (const layer of ['arteries', 'veins', 'nerves']) {
  const path = `public/models/${region}/twigs-${layer}.bin`
  const file = readFileSync(path)
  const lines = unpack(file.buffer.slice(file.byteOffset, file.byteOffset + file.length)).flatMap((g) => {
    let at = 0
    return Array.from(g.counts, (count) => {
      const points = Array.from({ length: count }, (_, k) => Array.from(g.points.subarray((at + k) * 3, (at + k) * 3 + 3)))
      const radii = Array.from(g.radii.subarray(at, at + count))
      at += count
      return { partId: g.partId, level: g.level, points, radii, skin: g.skin, from: count }
    })
  })
  // from: the first point of a line that belongs to the skin. What grows from there belongs to it too.
  const floats = (q) => {
    const { distance } = body.closestPointToPoint(p.fromArray(q))
    return distance > FAR && skin.closestPointToPoint(p).distance < distance
  }
  for (const l of lines) {
    const at = l.points.findIndex(floats)
    if (at >= 0) l.from = at
    if (l.skin) l.from = Math.min(l.from, 1) // marked before. Its first point can still be the end of the piece before it
  }
  for (let changed = true; changed; ) {
    changed = false
    const under = new Set(lines.flatMap((l) => l.points.slice(l.from).map((q) => `${l.partId} ${key(q)}`)))
    for (const l of lines) if (l.from > 0 && under.has(`${l.partId} ${key(l.points[0])}`)) [l.from, changed] = [0, true]
  }
  const groups = new Map()
  const add = (l, skin, points, radii) => {
    if (points.length < 2) return
    const name = `${Number(skin)} ${l.partId} ${l.level}`
    if (!groups.has(name)) groups.set(name, { partId: l.partId, level: l.level, skin, lines: [] })
    groups.get(name).lines.push({ points, radii })
  }
  for (const l of lines) {
    add(l, false, l.points.slice(0, l.from), l.radii.slice(0, l.from))
    const start = Math.max(0, l.from - 1) // it joins the piece before it
    if (l.from < l.points.length) add(l, true, l.points.slice(start), l.radii.slice(start))
  }
  for (const g of groups.values()) g.lines.sort((a, b) => Math.max(...b.radii) - Math.max(...a.radii))
  // Those of the skin come last: Twigs.jsx counts on it. The thick lines come first, as in pack_twigs.mjs.
  writeFileSync(path, pack([...groups].sort(([a], [b]) => (a < b ? -1 : 1)).map(([, g]) => g)))
  const under = lines.filter((l) => l.from < l.points.length).length
  console.log(layer, lines.length, 'branches,', under, 'under the skin')
}
