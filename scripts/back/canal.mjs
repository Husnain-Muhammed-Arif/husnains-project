// The vertebral canal and the intervertebral foramina of our own bones, measured: the widest free way through them.
// All in mm, in the space of the bones: x left, y back, z up. Saved in canal.json, because measuring takes a minute.
// node scripts/back/canal.mjs
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { Vector3 } from 'three'
import { nearest, shape } from '../abdomen/tools.mjs'

export const NAMES = ['C1', 'C2', 'C3', 'C4', 'C5', 'C6', 'C7', 'T1', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'T8', 'T9', 'T10', 'T11', 'T12', 'L1', 'L2', 'L3', 'L4', 'L5', 'S']
export const COLUMN = ['FMA12519', 'FMA12520', 'FMA12521', 'FMA12522', 'FMA12523', 'FMA12524', 'FMA12525', 'FMA9165', 'FMA9187', 'FMA9209', 'FMA9248', 'FMA9922', 'FMA9945', 'FMA9968', 'FMA9991', 'FMA10014', 'FMA10037', 'FMA10059', 'FMA10081', 'FMA13072', 'FMA13073', 'FMA13074', 'FMA13075', 'FMA13076', 'FMA16202']
// Under each vertebra from C2 on.
export const DISCS = ['FMA25058', 'FMA13896', 'FMA13897', 'FMA13898', 'FMA13899', 'FMA13900', 'FMA10458', 'FMA13495', 'FMA13500', 'FMA13501', 'FMA13502', 'FMA13503', 'FMA13504', 'FMA13505', 'FMA13506', 'FMA13507', 'FMA13508', 'FMA13509', 'FMA16033', 'FMA16034', 'FMA16035', 'FMA16036', 'FMA16037']
const V = (x, y, z) => new Vector3(x, y, z), WALLS = [...COLUMN, ...DISCS, 'FMA52735']
const near = (z, m = 14) => WALLS.map(shape).filter(({ box }) => box.min.z < z + m && box.max.z > z - m)
export const room = (v, walls = near(v.z)) => walls.reduce((d, t) => (t.box.distanceToPoint(v) > d ? d : Math.min(d, nearest(t, v).d)), 40)
const saved = new URL('canal.json', import.meta.url)

function measure() {
  // The middle of the canal: from C3 up and down, each time the freest place near the last one.
  const middle = []
  for (const way of [1, -1]) {
    let at = V(-0.5, -74.5, 1434), step = V(0, 0, 0)
    for (let z = way > 0 ? 1434 : 1429; way > 0 ? z <= 1494 : z >= 924; z += 5 * way) {
      const walls = near(z, 9), from = V(at.x, at.y + Math.max(-4, Math.min(4, step.y)), z)
      let best, most = -1e9
      for (let dy = -6; dy <= 6; dy += 1) for (let dx = -2; dx <= 2; dx += 1) {
        const p = V(from.x + dx, from.y + dy, z), free = room(p, walls) - 0.06 * Math.abs(dy) - 0.35 * Math.abs(p.x + 0.5)
        if (free > most) { most = free; best = p }
      }
      step = V(0, best.y - at.y, 0); at = best
      middle.push([best.x, best.y, z, room(best, walls)])
    }
  }
  middle.sort((a, b) => b[2] - a[2])
  // The foramina between two vertebrae: beside the canal, the freest place at the height of the disc and a little above it.
  const y = (z) => middle.reduce((m, p) => (Math.abs(p[2] - z) < Math.abs(m[2] - z) ? p : m))[1]
  const foramina = []
  for (let i = 1; i < 24; i++) {
    const disc = shape(DISCS[i - 1]).box, z = (disc.min.z + disc.max.z) / 2
    // Where it should be: in the neck at the height of the disc, lower down behind the lower half of the vertebral body above the disc.
    const x = i < 7 ? 14 : i < 19 ? 12 : 17, up = i < 7 ? 3 : i < 19 ? 10 : 9
    let best, most = -1e9
    for (let dz = up - 7; dz <= up + 7; dz += 1) for (let dy = -9; dy <= 3; dy += 1) {
      const free = [1, -1].map((side) => room(V(side * x - 0.5, y(z + dz) + dy, z + dz))), how = Math.min(...free) - 0.12 * Math.abs(dz - up)
      if (how > most) { most = how; best = [x, y(z + dz) + dy, z + dz, Math.min(...free)] }
    }
    foramina.push({ under: NAMES[i], z: +z.toFixed(1), at: best.map((v) => +v.toFixed(2)) })
  }
  return { middle: middle.map((p) => p.map((v) => +v.toFixed(2))), foramina }
}
if (process.argv[1] === fileURLToPath(import.meta.url) || !existsSync(saved)) writeFileSync(saved, JSON.stringify(measure()).replaceAll('],[', '],\n['))
export const { middle, foramina } = JSON.parse(readFileSync(saved, 'utf8'))
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  console.log(middle.filter((_, i) => i % 3 === 0).map((p) => p.join(' ')).join('\n'))
  console.log(foramina.map((f) => `${f.under} disc ${f.z}  ${f.at}`).join('\n'))
}
