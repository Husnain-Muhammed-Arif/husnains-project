// Compare the two bone exports: detail, position, and shape. Usage: node scripts/compare_bones.mjs
import { readFileSync } from 'node:fs'

const load = (f) => JSON.parse(readFileSync(new URL(`../assets-src/${f}`, import.meta.url)))
const z = load('report-z.json')
const bp = load('report-bp.json')

const sub = (a, b) => a.map((v, i) => v - b[i])
const len = (a) => Math.hypot(...a)
const mean = (a) => a.reduce((s, v) => s + v, 0) / a.length
const boxMid = (pts) => [0, 1, 2].map((i) => {
  const c = pts.map((p) => p[i])
  return (Math.min(...c) + Math.max(...c)) / 2
})
// Average distance from each point of a to the nearest point of b
const gap = (a, b) => mean(a.map((p) => Math.min(...b.map((q) => len(sub(p, q))))))

const rows = z.map((a, i) => {
  const b = bp[i]
  if (a.id !== b.id) throw new Error(`order differs: ${a.id} ${b.id}`)
  const ca = boxMid(a.points_mm)
  const cb = boxMid(b.points_mm)
  return {
    bone: a.id,
    zPoints: a.verts,
    bpPoints: b.verts,
    offsetMm: +len(sub(ca, cb)).toFixed(1),
    dx: +(ca[0] - cb[0]).toFixed(1),
    dy: +(ca[1] - cb[1]).toFixed(1),
    dz: +(ca[2] - cb[2]).toFixed(1),
    shapeGapMm: +gap(a.points_mm.map((p) => sub(p, ca)), b.points_mm.map((p) => sub(p, cb))).toFixed(2),
    bpLeftVsMirroredRightMm: b.mirror_gap_mm,
  }
})
console.table(rows)
console.log('total points: Z', z.reduce((s, r) => s + r.verts, 0), 'BP', bp.reduce((s, r) => s + r.verts, 0))
console.log('left side check (x > 0): Z', z.every((r) => r.centre_mm[0] > 0), 'BP', bp.every((r) => r.centre_mm[0] > 0))
