// The spinal cord, its coverings, roots and ganglia. No free model has them for our spine (the cord of Z-Anatomy comes from a
// source with an unclear license, and its dura ends at L2), so they are drawn inside the measured canal of our own bones.
//   Width, depth and place of every segment of the cord: Frostell and others 2016 (Front Neurol 7:238, CC BY), tables 3 to 5.
//   What runs where, the end of the cord (L1/L2) and of the dural sac (S2), and which nerve leaves where: Moore, chapter 2,
//   "Contents of Vertebral Canal", Table 2.14.
import { Vector3 } from 'three'
import { appShape, nearest, shape } from '../abdomen/tools.mjs'
import { COLUMN, foramina, middle, room } from './canal.mjs'
import { put, save } from './out.mjs'

const V = (x, y, z) => new Vector3(x, y, z), lerp = (a, b, t) => a + (b - a) * t, clamp = (v, a, b) => Math.min(b, Math.max(a, v))
// A value between the rows of a table: [[key, value, ...], ...], keys going down.
export const table = (rows, k, col = 1) => {
  if (k >= rows[0][0]) return rows[0][col]
  for (let i = 1; i < rows.length; i++) if (k >= rows[i][0]) return lerp(rows[i][col], rows[i - 1][col], (k - rows[i][0]) / (rows[i - 1][0] - rows[i][0]))
  return rows.at(-1)[col]
}
const smooth = (values, zs, width) => zs.map((z) => { let s = 0, w = 0; values.forEach((v, i) => { const g = Math.exp(-(((zs[i] - z) / width) ** 2)); s += v * g; w += g }); return s / w })

// The middle of the canal. The sacrum of the model is solid, so there it runs 8 mm inside its back.
const SACRAL = [[915, -56.5], [905, -47], [895, -38], [885, -31], [875, -24], [865, -18.5], [855, -17.5], [845, -16.5], [835, -15.5]]
const line = [...middle.filter((p) => p[2] >= 924).map((p) => [p[2], p[1]]), ...SACRAL], lineZ = line.map((p) => p[0])
const Y = smooth(line.map((p) => p[1]), lineZ, 8).map((y, i) => [lineZ[i], y])
export const X0 = -0.5
export const centre = (z) => V(X0, table(Y, z), z)
// Backward, at right angles to the canal.
export const backward = (z) => { const d = centre(z - 4).sub(centre(z + 4)).normalize(); return V(0, -d.z, d.y).normalize() }

// How high the segments of the cord lie. The heights of the vertebrae are our own, their share of the column is Table 4.
const VERTEBRAL = [0, 3.2, 6.4, 9.1, 11.9, 14.6, 17.2, 20.2, 23.6, 27.3, 31.1, 34.9, 38.8, 42.9, 47.3, 51.7, 56.3, 61.2, 66.2, 71.7, 77.3]
const HEIGHTS = [1491, 1474, ...foramina.slice(0, 19).map((f) => f.z)]
const heightAt = (share) => table(VERTEBRAL.map((v, i) => [-v, HEIGHTS[i]]), -share / 1.29)
export const SEGMENTS = [['C1', 1.6, 11.3, 8.3], ['C2', 3.9, 11.5, 8.2], ['C3', 7.3, 12, 8], ['C4', 10.8, 12.8, 7.7], ['C5', 14.3, 13.3, 7.4], ['C6', 17.6, 13.1, 7], ['C7', 20.8, 12.5, 6.9], ['C8', 24.1, 11.3, 6.8],
  ['T1', 27.7, 10.7, 6.9], ['T2', 31.6, 10, 6.9], ['T3', 36, 9.6, 6.8], ['T4', 41, 9.5, 6.6], ['T5', 46.1, 9.2, 6.4], ['T6', 51.8, 8.7, 6.4], ['T7', 57.4, 8.4, 6.3], ['T8', 62.7, 8.3, 6.3], ['T9', 67.8, 8.6, 6.5], ['T10', 72.4, 8.6, 6.5], ['T11', 76.7, 8.3, 6.4], ['T12', 80.6, 8.2, 6.4],
  ['L1', 84.2, 8.6, 6.7], ['L2', 87, 9.1, 7.2], ['L3', 89.4, 9.4, 7.5], ['L4', 91.6, 9.3, 7.5], ['L5', 93.3, 8.8, 7.1], ['S1', 94.9, 8.4, 6.8], ['S2', 96.4, 7.1, 5.8], ['S3', 97.8, 6.3, 5.2], ['S4', 99.1, 5.5, 4.6], ['S5', 100, 4.7, 3.9]]
  .map(([name, end, wide, deep], i, all) => ({ name, top: heightAt(i ? all[i - 1][1] : 0), low: heightAt(end), wide, deep }))
SEGMENTS.push({ name: 'Co', top: SEGMENTS.at(-1).low, low: SEGMENTS.at(-1).low - 3, wide: 3.4, deep: 3 })
const CORD_END = SEGMENTS.at(-1).low - 5
const SIZE = SEGMENTS.map((s) => [(s.top + s.low) / 2, s.wide / 2, s.deep / 2]).concat([[CORD_END, 0.7, 0.7]])
const cordTop = 1493

// The dural sac: some room around the cord, wider below it, and never into bone, discs or ligaments.
const SAC_END = 880
const WANTED = [[1494, 8.6, 7], [1430, 8.7, 6], [1383, 7.6, 5.6], [1300, 6.6, 5.6], [1120, 6.6, 5.7], [1050, 7.6, 6.2], [930, 7.4, 6], [905, 5.5, 4.6], [890, 3.8, 3.2], [SAC_END, 0.9, 0.9]]
const LIGAMENTS = [['chest', 'ligamenta-flava'], ['back', 'ligamenta-flava'], ['chest', 'posterior-longitudinal-ligament'], ['back', 'posterior-longitudinal-ligament']].map(([r, id]) => appShape(r, 'ligaments', id))
const free = (p) => LIGAMENTS.reduce((d, t) => (t.box.distanceToPoint(p) > d ? d : Math.min(d, nearest(t, p).d + 0.6)), room(p))
const rings = []
for (let z = 1494; z >= SAC_END; z -= 6) {
  const A = table(WANTED, z, 1), B = table(WANTED, z, 2), n = backward(z)
  if (z < 922) { rings.push([z, 0, 1]); continue } // inside the solid sacrum
  let best = [0, 0.5], most = -1e9
  for (let shift = -4; shift <= 4; shift += 1) for (const k of [1, 0.93, 0.86, 0.79, 0.72]) {
    const c = centre(z).addScaledVector(n, shift)
    let least = 9
    for (let i = 0; i < 14 && least > -2; i++) { const a = (i / 14) * 2 * Math.PI; least = Math.min(least, free(c.clone().add(V(Math.sin(a) * A * k, 0, 0)).addScaledVector(n, Math.cos(a) * B * k))) }
    const how = Math.min(least, 1) * 3 + k * 4 - Math.abs(shift) * 0.05
    if (how > most) { most = how; best = [shift, k] }
  }
  rings.push([z, ...best])
}
const ringZ = rings.map((r) => r[0]), shifts = smooth(rings.map((r) => r[1]), ringZ, 9).map((v, i) => [ringZ[i], v]), sizes = smooth(rings.map((r) => r[2]), ringZ, 9).map((v, i) => [ringZ[i], v])
export const sac = (z) => ({ at: centre(z).addScaledVector(backward(z), table(shifts, z)), n: backward(z), a: table(WANTED, z, 1) * table(sizes, z), b: table(WANTED, z, 2) * table(sizes, z) })
export const cord = (z) => { const s = sac(z), a = Math.min(table(SIZE, z, 1), s.a - 0.9), b = Math.min(table(SIZE, z, 2), s.b - 0.9); return { at: s.at.clone().addScaledVector(s.n, -Math.max(0, (s.b - b) * 0.2)), n: s.n, a, b } }
// A place on or beside a ring. angle: 0 is behind, 90 left, 180 in front.
export const around = ({ at, n, a, b }, angle, more = 0) => { const t = (angle * Math.PI) / 180; return at.clone().add(V(Math.sin(t) * (a + more), 0, 0)).addScaledVector(n, Math.cos(t) * (b + more)) }

function skin(list, caps = [true, true]) { // rings of points, one under the other
  const tris = [], N = list[0].length
  for (let i = 0; i + 1 < list.length; i++) for (let k = 0; k < N; k++) { const m = (k + 1) % N; tris.push([list[i][k], list[i + 1][k], list[i + 1][m]], [list[i][k], list[i + 1][m], list[i][m]]) }
  for (const [ring, on] of [[list[0], caps[0]], [list.at(-1), caps[1]]]) if (on) { const c = ring.reduce((m, p) => m.add(p), V(0, 0, 0)).divideScalar(N); for (let k = 0; k < N; k++) tris.push([c, ring[k], ring[(k + 1) % N]]) }
  return tris
}
const down = (top, low, step) => { const n = Math.max(2, Math.round((top - low) / step)); return Array.from({ length: n + 1 }, (_, i) => lerp(top, low, i / n)) }
// The grooves of the cord: deep in front (median fissure), shallow behind, and faint where the roots enter.
const groove = (angle, at, wide, deep) => deep * Math.exp(-(((((angle - at + 540) % 360) - 180) / wide) ** 2))
const ANGLES = [0, 6, 14, 24, 33, 40, 48, 60, 75, 90, 105, 120, 135, 148, 158, 166, 172, 176, 180, 184, 188, 194, 202, 212, 225, 240, 255, 270, 285, 300, 312, 320, 327, 336, 346, 354]
const cordRing = (z) => { const c = cord(z), s = c.a / 5; return ANGLES.map((g) => around(c, g, -s * (groove(g, 180, 5, 1.5) + groove(g, 0, 6, 0.5) + groove(g, 40, 6, 0.28) + groove(g, 320, 6, 0.28)))) }
const seg = (name) => SEGMENTS.find((s) => s.name === name)
for (const [name, top, low, step] of [['cervical', cordTop, seg('C8').low, 4], ['thoracic', seg('T1').top, seg('T12').low, 6], ['lumbar', seg('L1').top, seg('L5').low, 3.5], ['conus', seg('S1').top, CORD_END, 2]]) save(`cord-${name}`, skin(down(top, low, step).map(cordRing), [name === 'cervical', name === 'conus']))

// Where each nerve leaves. C1 and C2 have no disc beside them, and those of the sacrum lie in its canal.
export const EXITS = {
  C1: [16.5, -70.5, 1486], C2: [16, -72, 1468], ...Object.fromEntries(foramina.map((f, i) => [['C3', 'C4', 'C5', 'C6', 'C7', 'C8'][i] ?? f.under, f.at])),
  S1: [16, -46, 903], S2: [13, -34, 884], S3: [11, -20.5, 868], S4: [8.5, -17.5, 851], S5: [6, -16.5, 841], Co: [3.5, -16, 837],
}
const ORDER = Object.keys(EXITS), kind = (n) => n.slice(0, 1) === 'C' && n !== 'Co' ? 'cervical' : n[0] === 'T' ? 'thoracic' : n[0] === 'L' ? 'lumbar' : 'sacral'
const RISE = { cervical: 3, thoracic: 8, lumbar: 17, sacral: 13 }
const THICK = { cervical: 0.75, thoracic: 0.5, lumbar: 0.75, sacral: 0.55 }
export const exitOf = (name, side) => V(side * EXITS[name][0] + X0, EXITS[name][1], EXITS[name][2])
const leaves = (name) => Math.max(EXITS[name][2] + RISE[kind(name)], SAC_END + 3 + (ORDER.length - ORDER.indexOf(name)) * 0.8)
// Out of the cord: a root may touch it, not run through it.
const besideCord = (p, r) => { if (p.z < CORD_END + 1) return p; const c = cord(p.z), d = p.clone().sub(c.at), x = d.x, y = d.dot(c.n), how = Math.hypot(x / (c.a + r + 0.15), y / (c.b + r + 0.15)); return how >= 1 || how === 0 ? p : c.at.clone().add(V(x / how, 0, 0)).addScaledVector(c.n, y / how) }

const ganglia = [], sleeves = []
const ball = (at, way, long, thick) => { const s = way.clone().cross(V(0, 1, 0.2)).normalize(), u = way.clone().cross(s); return skin(steps(8).map((t) => { const g = lerp(-0.97, 0.97, t), r = Math.sqrt(1 - g * g) * thick; return steps(9).slice(0, 9).map((k) => at.clone().addScaledVector(way, g * long).addScaledVector(s, Math.cos(k * 2 * Math.PI) * r).addScaledVector(u, Math.sin(k * 2 * Math.PI) * r)) })) }
const steps = (n) => Array.from({ length: n + 1 }, (_, i) => i / n)
const pipe = (points, r0, r1) => { const list = points.map((p, i) => { const way = (points[i + 1] ?? p).clone().sub(points[i - 1] ?? p).normalize(), s = way.clone().cross(V(0, 1, 0.3)).normalize(), u = way.clone().cross(s), r = lerp(r0, r1, i / (points.length - 1)); return steps(9).slice(0, 9).map((k) => p.clone().addScaledVector(s, Math.cos(k * 2 * Math.PI) * r).addScaledVector(u, Math.sin(k * 2 * Math.PI) * r)) }); return skin(list, [false, false]) }
export const TRUNKS = {}
ORDER.forEach((name, order) => {
  const s = seg(name), group = kind(name), r = THICK[group] * (['S4', 'S5', 'Co'].includes(name) ? 0.7 : 1), tail = order >= ORDER.indexOf('L2')
  for (const side of [1, -1]) {
    const F = exitOf(name, side), zd = Math.min(leaves(name), s.low - 0.5), sacHere = sac(zd), door = around(sacHere, side * 92, -0.4), mark = `${name}${side > 0 ? 'L' : 'R'}`
    const towards = F.clone().sub(door).normalize(), sacral = group === 'sacral'
    const thick = sacral ? (name === 'S1' ? 2.4 : name === 'S2' ? 2 : name === 'S3' ? 1.6 : 1.1) : clamp((foramina.find((f) => f.at === EXITS[name])?.at[3] ?? 3.4) - 0.9, 1.5, group === 'lumbar' ? 3 : 2.3)
    const G = F.clone().addScaledVector(towards, -1), end = V(F.x + side * (sacral ? 2 : 6), F.y - (sacral ? 1 : 0), F.z - (sacral ? 3 : 0))
    if (thick > 1.2) ganglia.push(...ball(G, towards, thick * 1.75, thick))
    for (const back of [true, false]) {
      const at = (back ? 38 : 145) * side, points = []
      // Four small roots from the cord come together in one.
      const low = Math.min(s.low - 2.5, s.top - 3), join = besideCord(around(cord(low), at + (back ? 14 : -14) * side, r + 0.5), r)
      const few = s.top - s.low < 6 ? 2 : s.top - s.low < 12 ? 3 : 4
      for (let k = 0; k < few; k++) { const z = lerp(s.top - 0.5, s.low + 0.5, (k + 0.5) / few), c = cord(z), p = around(c, at, -0.2), q = around(cord(lerp(z, low, 0.55)), at + (back ? 7 : -7) * side, 0.35); put(tail ? 'cauda-equina' : 'spinal-nerve-roots', `${back ? 1 : 2}:${mark}${k}`, [p, q, join], [r * 0.5, r * 0.45, r * 0.5]) }
      points.push(join)
      // Down beside the others: the next to leave lies at the side, those of the sacrum near the middle.
      for (let z = low - 9; z > zd + 5; z -= 9) { const c = sac(z), j = (z - zd) / 32, x = side * (c.a - 0.9) * Math.max(0.13, 0.9 - 0.15 * j), y = (c.b - 1) * (back ? 0.55 - 0.05 * j : -0.15 - 0.03 * j); points.push(besideCord(c.at.clone().add(V(x, 0, 0)).addScaledVector(c.n, y), r)) }
      points.push(besideCord(door.clone().add(V(-side * 0.7, 0, 0)).addScaledVector(sacHere.n, (back ? 1 : -1) * (r + 0.1)), r))
      if (back) points.push(G.clone().addScaledVector(towards, -thick * 1.1))
      else { const off = sacHere.n.clone().multiplyScalar(-(Math.max(thick, 0.6) + r * 0.75)); points.push(G.clone().addScaledVector(towards, -thick * 0.9).add(off), G.clone().addScaledVector(towards, thick * 0.7).add(off), end) }
      put(tail ? 'cauda-equina' : 'spinal-nerve-roots', `${back ? 1 : 2}:${mark}`, points, r)
    }
    // The spinal nerve, where both roots are one again.
    put('spinal-nerves', `${1 + ['cervical', 'thoracic', 'lumbar', 'sacral'].indexOf(group)}:${mark}`, [G.clone().addScaledVector(towards, thick * 1.2), F.clone().lerp(end, 0.6), end], [r * 1.5, r * 1.9, r * 1.9])
    TRUNKS[mark] = { end, r: r * 1.9 }
    if (thick > 1.2) sleeves.push(...pipe([door.clone().addScaledVector(towards, -1.2), door.clone().lerp(G, 0.5), G, G.clone().addScaledVector(towards, thick * 2)], Math.min(1.9, thick + 0.2), thick + 0.35))
  }
})
save('ganglia', ganglia)
save('dura', [...skin(down(1494, SAC_END, 7).map((z) => { const c = sac(z); return steps(20).slice(0, 20).map((t) => around(c, t * 360)) }), [false, true]), ...sleeves])

// The filum terminale: inside the sac to S2, then with a cover of dura through the sacral hiatus to the back of the coccyx.
const inner = down(CORD_END + 1, SAC_END + 1, 12).map((z) => sac(z).at)
put('filum-terminale', '1:', inner, 0.55)
put('filum-terminale', '2:', [sac(SAC_END + 1).at, ...[868, 856, 845, 836].map(centre), V(X0, -14.2, 828), V(X0, -13.9, 820)], 0.75)

// The denticulate ligaments: a thin sheet on each side of the cord, with teeth to the dura between the nerves.
const teeth = []
for (const side of [1, -1]) {
  const tips = ORDER.slice(0, 20).map((n, i, l) => (leaves(n) + leaves(l[i + 1] ?? 'L1')) / 2).filter((z) => z > CORD_END + 12), zs = down(1488, CORD_END + 10, 1.7)
  const rows = zs.map((z) => { const c = cord(z), s = sac(z), reach = Math.max(0.12, 1 - Math.min(...tips.map((t) => Math.abs(t - z))) / 4.2), a = around(c, side * 92, -0.15), b = a.clone().lerp(around(s, side * 92, -0.05), reach); return [a, b] })
  const t = 0.13, up = (p, z, d) => p.clone().addScaledVector(backward(z), d), quad = (a, b, c, d) => teeth.push([a, b, c], [a, c, d])
  for (let i = 0; i + 1 < rows.length; i++) { const [a, b] = rows[i], [c, d] = rows[i + 1], z = zs[i]; quad(up(a, z, t), up(b, z, t), up(d, z, t), up(c, z, t)); quad(up(a, z, -t), up(c, z, -t), up(d, z, -t), up(b, z, -t)); quad(up(b, z, t), up(b, z, -t), up(d, z, -t), up(d, z, t)) }
}
save('denticulate', teeth)
console.log('cord ends at', CORD_END.toFixed(0), ' C5', seg('C5').top.toFixed(0), seg('C5').low.toFixed(0), ' T12', seg('T12').top.toFixed(0), seg('T12').low.toFixed(0), ' smallest sac', Math.min(...sizes.map((s) => s[1])).toFixed(2), 'at', sizes.reduce((m, s) => (s[1] < m[1] ? s : m))[0])
export const VERTEBRAE = COLUMN.map((n) => shape(n))
