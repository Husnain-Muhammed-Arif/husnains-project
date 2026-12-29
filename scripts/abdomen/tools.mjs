// Tools to draw vessels, nerves and ducts along our own organs. All in mm, in the space of the bones: x left, y back, z up.
// A line goes smoothly through the points it is given, and is then moved out of the shapes and lines it may not enter.
import { existsSync, readFileSync } from 'node:fs'
import { BufferAttribute, BufferGeometry, CatmullRomCurve3, DoubleSide, Ray, Vector3 } from 'three'
import { MeshBVH } from 'three-mesh-bvh'

const root = new URL('../../', import.meta.url), V = (p) => new Vector3(p[0], p[1], p[2])
export const FILES = {
  colon: 'FMA14543nsn', ileum: 'FMA7208', jejunum: 'FMA7207', duodenum: 'FMA7206', stomach: 'FMA7148', appendix: 'FMA14542', gallbladder: 'FMA7202',
  pancreas: 'FMA7198nsn', liver: 'FMA7197', spleen: 'FMA7196', rightKidney: 'FMA7204', leftKidney: 'FMA7205', rightAdrenal: 'FMA15629', leftAdrenal: 'FMA15630',
  rightUreter: 'FMA15571', leftUreter: 'FMA15572', cava: 'FMA10951', aorta: 'FMA3784', splenicVein: 'FMA14331', mesocolicTaenia: 'FMA76891',
}
export const soup = (name) => {
  const b = readFileSync(['chest', 'abdomen', 'back', 'pelvis', 'skin'].map((f) => new URL(`assets-src/bodyparts3d-3.0-whole/${f}/${name}.stl`, root)).find(existsSync)), n = b.readUInt32LE(80), p = new Float32Array(n * 9)
  for (let i = 0; i < n; i++) for (let k = 0; k < 9; k++) p[i * 9 + k] = b.readFloatLE(84 + i * 50 + 12 + k * 4)
  return p
}
export function soup4(name, shift = [0, 0, 0]) { // a shape of BodyParts3D 4.0, moved
  const v = [], p = []
  for (const l of readFileSync(['partof', 'isa'].map((k) => new URL(`assets-src/bodyparts3d-${k}/unpacked/${k}_BP3D_4.0_obj_99/${name}.obj`, root)).find(existsSync), 'latin1').split('\n')) { const a = l.trim().split(/\s+/); if (a[0] === 'v') v.push(a.slice(1, 4).map((x, i) => +x + shift[i])); else if (a[0] === 'f') for (let k = 2; k < a.length - 1; k++) p.push(...[a[1], a[k], a[k + 1]].flatMap((x) => v[+x.split('/')[0] - 1])) }
  return new Float32Array(p)
}
export function treeOf(p) {
  const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(p, 3)); g.computeBoundingBox()
  const t = new MeshBVH(g, { indirect: true }); t.box = g.boundingBox; t.soup = p; return t
}
const trees = new Map()
export const shape = (name) => { if (!trees.has(name)) trees.set(name, treeOf(soup(FILES[name] ?? name))); return trees.get(name) }
export function appShape(region, layer, id) { // a shape of the app, such as a muscle
  const key = `${region} ${layer} ${id}`; if (trees.has(key)) return trees.get(key)
  const glb = readFileSync(new URL(`public/models/${region}/${layer}.glb`, root)), length = glb.readUInt32LE(12), m = JSON.parse(glb.subarray(20, 20 + length)), out = []
  const list = (i, T, each) => { const a = m.accessors[i], s = glb.byteOffset + 28 + length + (m.bufferViews[a.bufferView].byteOffset ?? 0) + (a.byteOffset ?? 0); return new T(glb.buffer.slice(s, s + a.count * each * T.BYTES_PER_ELEMENT)) }
  for (const n of m.nodes) if (n.extras?.partId === id) for (const { indices, attributes } of m.meshes[n.mesh].primitives) {
    const p = list(attributes.POSITION, Float32Array, 3), T = { 5121: Uint8Array, 5123: Uint16Array, 5125: Uint32Array }[m.accessors[indices].componentType]
    for (const i of list(indices, T, 1)) out.push(p[i * 3] * 1000, -p[i * 3 + 2] * 1000, p[i * 3 + 1] * 1000)
  }
  if (!out.length) throw new Error('no shape ' + key)
  trees.set(key, treeOf(new Float32Array(out))); return trees.get(key)
}

const WAYS = [[.31, .2, .93], [-.5, .33, .8], [.1, -.95, .3]].map((d) => V(d).normalize()), hit = {}
export const inside = (t, v) => t.box.containsPoint(v) && WAYS.reduce((k, d) => k + (t.raycast(new Ray(v.clone(), d), DoubleSide).length % 2), 0) > 1
// The nearest place on a surface, the distance (minus: inside) and the way out.
export function nearest(t, v) {
  const r = t.closestPointToPoint(v, hit), at = r.point.clone(), d = r.distance, inn = inside(t, v)
  const out = (inn ? at.clone().sub(v) : v.clone().sub(at)); if (out.lengthSq() < 1e-6) out.set(0, 0, 1)
  return { at, d: inn ? -d : d, out: out.normalize() }
}
export const on = (name, p, lift = 0) => { const n = nearest(shape(name), V(p)); return n.at.addScaledVector(n.out, lift).toArray() }

// Along a surface: the points are laid on it one after the other, and lifted off.
export function over(name, points, lift, step = 7) {
  const t = typeof name === 'string' ? shape(name) : name, c = new CatmullRomCurve3(points.map(V), false, 'centripetal'), n = Math.max(2, Math.round(c.getLength() / step))
  return c.getSpacedPoints(n).map((v) => { let q = nearest(t, v); if (q.d < 0) q = nearest(t, q.at.clone().addScaledVector(q.out, .5)); return q.at.addScaledVector(q.out, lift).toArray() })
}

const drawn = [] // every line so far: { id, pts, r }
const box = (pts, m) => { const b = [9e9, 9e9, 9e9, -9e9, -9e9, -9e9]; for (const p of pts) p.toArray().forEach((v, k) => { b[k] = Math.min(b[k], v - m); b[k + 3] = Math.max(b[k + 3], v + m) }); return b }
/* One line. points: the way. r: half the thickness, one number or [start, end].
   out: the names of shapes it may not enter. tight: shapes it may press into a little (half its thickness).
   lines: false when it need not keep away from other lines. free: how many mm at each end may touch a shape or line, [start, end].
   rounds: how long it is moved. */
export function draw(id, points, { r = 1, out = [], tight = [], lines = true, free = [4, 4], rounds = 70, keep = .12, note } = {}) {
  const c = new CatmullRomCurve3(points.map(V), false, 'centripetal'), length = c.getLength(), n = Math.max(3, Math.round(length / 3)), first = c.getSpacedPoints(n), pts = first.map((p) => p.clone())
  const R = (i) => (Array.isArray(r) ? r[0] + (r[1] - r[0]) * i / n : r), sum = new Vector3(), way = new Vector3(), T = [...out.map((s) => [s, .3]), ...tight.map((s) => [s, -.5])].map(([s, room]) => [typeof s === 'string' ? shape(s) : s, room, s])
  const b = box(pts, 25), others = lines ? drawn.filter((o) => o.id.split('/')[0] !== id.split('/')[0] || true).filter((o) => [0, 1, 2].every((k) => o.b[k] < b[k + 3] && o.b[k + 3] > b[k])) : []
  const along = (i) => i * length / n
  for (let round = 0; round < rounds; round++) {
    const next = pts.map((p) => p.clone()), last = round > rounds - 12
    for (let i = 1; i < n; i++) {
      sum.copy(pts[i - 1]).add(pts[i + 1]).multiplyScalar(.5); next[i].lerp(sum, last ? .25 : .5); next[i].lerp(first[i], last ? 0 : keep)
      const near = along(i) < free[0] || length - along(i) < free[1], ri = R(i)
      if (near) continue
      for (const [t, room] of T) {
        if (t.box.distanceToPoint(next[i]) > ri + 1) continue
        const q = nearest(t, next[i]), need = ri * (room < 0 ? .5 : 1) + Math.max(room, 0); if (q.d < need) next[i].addScaledVector(q.out, Math.min(need - q.d, 3))
      }
      for (const o of others) {
        if ([0, 1, 2].some((k) => { const v = next[i].getComponent(k); return v < o.b[k] - ri || v > o.b[k + 3] + ri })) continue
        let best = 1e9, k = 0; for (let j = 0; j < o.pts.length; j++) { const d = o.pts[j].distanceToSquared(next[i]); if (d < best) { best = d; k = j } }
        const a = o.pts[Math.max(0, k - 1)], e = o.pts[Math.min(o.pts.length - 1, k + 1)]; way.copy(e).sub(a); const s = Math.min(1, Math.max(0, sum.copy(next[i]).sub(a).dot(way) / way.lengthSq())); sum.copy(a).addScaledVector(way, s)
        const need = ri + o.R(k) + .25, d = sum.distanceTo(next[i]); if (d < need && d > 1e-3) next[i].addScaledVector(next[i].clone().sub(sum).normalize(), Math.min((need - d), 2))
      }
    }
    for (let i = 1; i < n; i++) pts[i].copy(next[i])
  }
  const line = { id, pts, R, r, b: box(pts, 6), out, tight, free, length }; drawn.push(line); return line
}
export const at = (line, share) => line.pts[Math.round(share * (line.pts.length - 1))].toArray()
// The point of a line nearest to a place: where a branch leaves it.
export const from = (line, p) => line.pts.reduce((m, q) => (q.distanceTo(V(p)) < m.distanceTo(V(p)) ? q : m)).toArray()
// A line that lies there already, such as a real shape of a model: others keep away from it.
export const known = (id, points, r) => { const pts = points.map(V), line = { id, pts, R: () => r, r, b: box(pts, 6), length: 0, known: true }; drawn.push(line); return line }
// Beside another line: a vein next to its artery. side: the direction, mm: how far.
export const beside = (line, side, mm, part = [0, 1]) => { const s = V(side).normalize(), n = line.pts.length - 1; return line.pts.filter((_, i) => i % 3 === 0 || i === n).filter((_, i, l) => i / (l.length - 1) >= part[0] && i / (l.length - 1) <= part[1]).map((p) => p.clone().addScaledVector(s, mm).toArray()) }
export const all = () => drawn.filter((l) => !l.known)
// What is still wrong: how deep each line lies in the shapes of a list.
export function check(names) {
  for (const l of all()) { const bad = {}; l.pts.forEach((p, i) => { const s = i * l.length / (l.pts.length - 1); if (s < 4 || l.length - s < 4) return; for (const k of names) { const t = typeof k === 'string' ? shape(k) : k[1]; if (!t.box.containsPoint(p)) continue; const q = nearest(t, p); if (q.d < 0) { const o = (bad[typeof k === 'string' ? k : k[0]] ??= [0, 0]); o[0]++; if (q.d < o[1]) { o[1] = q.d; o[2] = p.toArray().map(Math.round).join() } } } }); const t = Object.entries(bad).filter(([, o]) => o[1] < -.8).map(([k, o]) => `${k} ${(-o[1]).toFixed(1)}mm x${o[0]} @${o[2]}`); if (t.length) console.log('  in', l.id.padEnd(30), t.join('; ')) }
}
