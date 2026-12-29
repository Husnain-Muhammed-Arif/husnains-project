// How far do the small branches of a region stick out of the skin the student sees? In millimetres.
// node scripts/twigs_outside.mjs chest
// node scripts/twigs_outside.mjs chest cut: also ends those branches where they leave the skin.
// The veins of the palm are left as they are: under solid skin they are not drawn (POKE_OUT in Viewer.jsx).
import { readFileSync, writeFileSync } from 'node:fs'
import { BufferAttribute, BufferGeometry, Triangle, Vector3 } from 'three'
import { MeshBVH } from 'three-mesh-bvh'
import { pack, unpack } from '../src/viewer/twigFile.js'

const [region, cut] = process.argv.slice(2)
const LEAVE = 'palmar-venous-network'
const SIZE = { 5121: Uint8Array, 5123: Uint16Array, 5125: Uint32Array }
const position = []
const index = []
for (const name of ['left-hand', 'left-upper-arm', 'chest', 'abdomen', 'back', 'pelvis']) {
  const glb = readFileSync(`public/models/${name}/skin.glb`)
  const length = glb.readUInt32LE(12)
  const model = JSON.parse(glb.subarray(20, 20 + length))
  const list = (id, Type, each) => {
    const a = model.accessors[id]
    const start = glb.byteOffset + 28 + length + (model.bufferViews[a.bufferView].byteOffset ?? 0) + (a.byteOffset ?? 0)
    return new Type(glb.buffer.slice(start, start + a.count * each * Type.BYTES_PER_ELEMENT))
  }
  for (const node of model.nodes) {
    if (node.mesh === undefined || node.extras?.alone) continue // all regions are here, so the spare pieces are left out
    if (node.translation || node.rotation || node.scale || node.matrix) throw new Error('a shape is moved')
    for (const { indices, attributes } of model.meshes[node.mesh].primitives) {
      const first = position.length / 3
      for (const v of list(attributes.POSITION, Float32Array, 3)) position.push(v)
      for (const v of list(indices, SIZE[model.accessors[indices].componentType], 1)) index.push(first + v)
    }
  }
}
const skin = new BufferGeometry()
skin.setAttribute('position', new BufferAttribute(new Float32Array(position), 3))
skin.setIndex(index)
const tree = new MeshBVH(skin, { indirect: true })
const top = position.reduce((m, v, i) => (i % 3 === 1 ? Math.max(m, v) : m), -9)
// Where the skin just ends (neck, waist, right arm), nothing can stick out of it.
const key = (i) => [0, 1, 2].map((c) => Math.round(position[i * 3 + c] * 1e5)).join()
const sides = new Map()
for (let i = 0; i < index.length; i += 3) {
  const k = [0, 1, 2].map((c) => key(index[i + c]))
  if (new Set(k).size < 3) continue
  for (let c = 0; c < 3; c++) {
    const side = [k[c], k[(c + 1) % 3]].sort().join('|')
    sides.set(side, (sides.get(side) ?? 0) + 1)
  }
}
const ends = [...new Set([...sides].filter(([, n]) => n === 1).flatMap(([s]) => s.split('|')))].map((k) => new Vector3(...k.split(',').map((v) => v / 1e5)))
const face = new Triangle()
const normal = new Vector3()
const p = new Vector3()
const from = new Vector3()
const order = skin.index.array
// How far this place is outside the skin, in millimetres. Zero or less: inside, or beside an end of the skin.
function beyondSkin(place) {
  const near = tree.closestPointToPoint(place)
  face.setFromAttributeAndIndices(skin.attributes.position, ...[0, 1, 2].map((k) => order[near.faceIndex * 3 + k]))
  face.getNormal(normal)
  const beyond = place.clone().sub(near.point).dot(normal) * 1000
  return { beyond: beyond > 0.05 && ends.every((e) => e.distanceTo(near.point) > 0.004) ? beyond : 0, away: near.distance * 1000 }
}
for (const layer of ['arteries', 'veins', 'nerves']) {
  const file = readFileSync(`public/models/${region}/twigs-${layer}.bin`)
  let points = 0
  const out = []
  const groups = unpack(file.buffer.slice(file.byteOffset, file.byteOffset + file.length))
  const gone = new Set() // group and point
  for (const [n, g] of groups.entries()) {
    const starts = new Set() // the first point of each line
    g.counts.reduce((at, count) => (starts.add(at), at + count), 0)
    for (let i = 0; i < g.points.length; i += 3) {
      points++
      p.fromArray(g.points, i)
      let { beyond, away } = beyondSkin(p)
      // Two points can both be inside, with the gap between the arm and the chest between them.
      if (!beyond && !starts.has(i / 3)) {
        from.fromArray(g.points, i - 3)
        const steps = Math.floor(from.distanceTo(p) / 0.002)
        for (let k = 1; k < steps && !beyond; k++) ({ beyond, away } = beyondSkin(from.clone().lerp(p, k / steps)))
      }
      if (beyond) {
        if (g.partId !== LEAVE) gone.add(`${n} ${i / 3}`)
        out.push({ part: g.partId, mm: +beyond.toFixed(2), away: +away.toFixed(2), at: p.toArray().map((v) => Math.round(v * 1000)) })
      }
    }
  }
  if (cut && gone.size > 0) {
    const lost = [] // where something was cut off, so what grew from there goes too
    const made = groups.map((g, n) => {
      let at = 0
      const lines = []
      for (const count of g.counts) {
        const all = Array.from({ length: count }, (_, k) => Array.from(g.points.subarray((at + k) * 3, (at + k) * 3 + 3)))
        const near = (a) => lost.some((b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) < 0.00005)
        let end = all.findIndex((_, k) => gone.has(`${n} ${at + k}`))
        if (near(all[0])) end = 0
        if (end < 0) end = count
        lost.push(...all.slice(end))
        if (end > 1) lines.push({ points: all.slice(0, end), radii: Array.from(g.radii.subarray(at, at + end)) })
        at += count
      }
      return { partId: g.partId, level: g.level, skin: g.skin, lines }
    })
    const count = (list, of) => list.reduce((s, g) => s + of(g), 0)
    console.log(layer, 'lines from', count(groups, (g) => g.counts.length), 'to', count(made, (g) => g.lines.length))
    writeFileSync(`public/models/${region}/twigs-${layer}.bin`, pack(made.filter((g) => g.lines.length > 0)))
  }
  out.sort((a, b) => b.mm - a.mm)
  console.log(layer, points, 'points,', out.length, 'outside', out.map((o) => `${o.part} ${o.mm} mm at ${o.at}`).slice(0, 40).join('\n   '))
}
console.log(ends.length, 'points on an end of the skin, the highest skin at', Math.round(top * 1000))
