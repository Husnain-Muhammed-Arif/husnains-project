// The lesser omentum: a thin sheet between the lesser curvature of our stomach, with the start of the duodenum, and the
// liver. That of Z-Anatomy does not reach our stomach. Drawn after Moore, chapter 5 ("Subdivisions of peritoneum"): it
// goes from the lesser curvature and the first part of the duodenum to the liver, and its free right edge holds the
// bile duct. Its two long edges are the shortest ways over the surfaces of our own stomach and liver.
// Writes scripts/drawn/lesser-omentum.stl (metres): node scripts/draw_lesser_omentum.mjs
import { readFileSync, writeFileSync } from 'node:fs'
import { CatmullRomCurve3, Vector3 } from 'three'

const at = (p) => new URL(p, import.meta.url)
function net(name) {
  const b = readFileSync(at(`../assets-src/bodyparts3d-3.0-whole/abdomen/${name}.stl`)), id = new Map(), pts = [], near = []
  for (let i = 0; i < b.readUInt32LE(80); i++) {
    const t = [0, 1, 2].map((k) => {
      const p = [0, 4, 8].map((o) => b.readFloatLE(84 + i * 50 + 12 + k * 12 + o)), key = p.map((v) => v.toFixed(2)).join()
      if (!id.has(key)) { id.set(key, pts.length); pts.push(new Vector3(...p)); near.push(new Set()) }
      return id.get(key)
    })
    for (const a of t) for (const c of t) if (a !== c) near[a].add(c)
  }
  return { pts, near }
}
// The shortest way over the surface between points near these places.
function way({ pts, near }, places) {
  const closest = (p) => pts.reduce((m, q, i) => (q.distanceTo(p) < pts[m].distanceTo(p) ? i : m), 0), stops = places.map((p) => closest(new Vector3(...p))), all = []
  for (let s = 0; s + 1 < stops.length; s++) {
    const far = new Map([[stops[s], 0]]), from = new Map(), open = new Set([stops[s]])
    while (open.size) {
      let i; for (const o of open) if (i === undefined || far.get(o) < far.get(i)) i = o
      open.delete(i); if (i === stops[s + 1]) break
      for (const j of near[i]) { const d = far.get(i) + pts[i].distanceTo(pts[j]); if (d < (far.get(j) ?? Infinity)) { far.set(j, d); from.set(j, i); open.add(j) } }
    }
    const back = []; for (let i = stops[s + 1]; i !== undefined; i = from.get(i)) back.push(pts[i]); all.push(...back.reverse().slice(s ? 1 : 0))
  }
  return new CatmullRomCurve3(all.filter((_, i) => i % 3 === 0 || i === all.length - 1))
}
const stomach = way(net('FMA7148'), [[3, -107, 1163], [-17, -149, 1096]]), start = way(net('FMA7206'), [[-19, -147, 1095], [-31, -131, 1099]])
const liver = way(net('FMA7197'), [[3, -112, 1154], [-6, -148, 1125], [-34, -140, 1111]])
const ACROSS = 44, UP = 8, THICK = 0.35
const low = [...stomach.getSpacedPoints(33), ...start.getSpacedPoints(ACROSS - 34)], high = liver.getSpacedPoints(ACROSS)
const row = low.map((a, i) => Array.from({ length: UP + 1 }, (_, k) => a.clone().lerp(high[i], k / UP)))
const normal = (i, k) => { const a = row[Math.min(i + 1, ACROSS)]?.[k] ?? row[i][k], b = row[Math.max(i - 1, 0)][k], c = row[i][Math.min(k + 1, UP)], d = row[i][Math.max(k - 1, 0)]; return a.clone().sub(b).cross(c.clone().sub(d)).normalize() }
const side = (s) => row.map((r, i) => r.map((p, k) => p.clone().addScaledVector(normal(i, k), s * THICK)))
const [A, B] = [side(1), side(-1)], tris = [], quad = (a, b, c, d) => tris.push([a, b, c], [a, c, d]), N = row.length - 1
for (let i = 0; i < N; i++) for (let k = 0; k < UP; k++) { quad(A[i][k], A[i + 1][k], A[i + 1][k + 1], A[i][k + 1]); quad(B[i][k], B[i][k + 1], B[i + 1][k + 1], B[i + 1][k]) }
for (let i = 0; i < N; i++) { quad(A[i][0], B[i][0], B[i + 1][0], A[i + 1][0]); quad(A[i][UP], A[i + 1][UP], B[i + 1][UP], B[i][UP]) }
for (let k = 0; k < UP; k++) { quad(A[0][k], A[0][k + 1], B[0][k + 1], B[0][k]); quad(A[N][k], B[N][k], B[N][k + 1], A[N][k + 1]) }
const out = Buffer.alloc(84 + tris.length * 50); out.writeUInt32LE(tris.length, 80)
tris.forEach((t, i) => t.forEach((p, k) => p.toArray().forEach((v, c) => out.writeFloatLE(v / 1000, 84 + i * 50 + 12 + k * 12 + c * 4))))
writeFileSync(at('drawn/lesser-omentum.stl'), out)
const say = (c) => c.map((p) => p.toArray().map(Math.round).join()).filter((_, i) => i % 6 === 0).join('  ')
console.log('Drawn', tris.length, 'triangles\nstomach', say(low), '\nliver  ', say(high))
