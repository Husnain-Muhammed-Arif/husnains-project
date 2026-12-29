// Ligaments of the back that no free model has, drawn on our own bones after Moore, chapter 2 ("Joints of Vertebral
// Bodies", "Joints of Vertebral Arches", "Craniovertebral Joints"). Drawn, not measured:
//   cruciate-*: the transverse ligament behind the dens, between the inner sides of the lateral masses of the atlas, and
//     the thin longitudinal bands from it to the occipital bone and to the body of the axis.
//   alar: two cords, about 5 mm thick, from the sides of the dens to the sides of the foramen magnum.
//   tectorial: from the body of the axis, behind the dens and its ligaments, through the foramen magnum to the clivus.
//   ao-front, ao-back: sheets from the arches of the atlas to the edges of the foramen magnum.
//   facet-joints: the capsules. Each covers the place where two articular processes nearly touch.
// Writes scripts/drawn/back-*.stl (metres): node scripts/draw_back_ligaments.mjs
import { writeFileSync } from 'node:fs'
import { CatmullRomCurve3, DoubleSide, Ray, Vector3 } from 'three'
import { ConvexGeometry } from 'three/examples/jsm/geometries/ConvexGeometry.js'
import { nearest, shape } from './abdomen/tools.mjs'

const ATLAS = 'FMA12519', AXIS = 'FMA12520', OCCIPUT = 'FMA52735'
const V = (x, y, z) => new Vector3(x, y, z)
const hit = (name, from, way) => shape(name).raycastFirst(new Ray(from, way), DoubleSide)?.point

function save(name, tris) {
  const out = Buffer.alloc(84 + tris.length * 50)
  out.writeUInt32LE(tris.length, 80)
  tris.forEach((t, i) => t.forEach((p, k) => p.toArray().forEach((v, c) => out.writeFloatLE(v / 1000, 84 + i * 50 + 12 + k * 12 + c * 4))))
  writeFileSync(new URL(`drawn/back-${name}.stl`, import.meta.url), out)
  console.log(name, tris.length, 'triangles')
}
// A sheet through rows of points, thick mm thick, closed all around.
function sheet(rows, thick) {
  const N = rows.length - 1, M = rows[0].length - 1
  const normal = (i, k) => rows[Math.min(i + 1, N)][k].clone().sub(rows[Math.max(i - 1, 0)][k]).cross(rows[i][Math.min(k + 1, M)].clone().sub(rows[i][Math.max(k - 1, 0)])).normalize()
  // Thinner at its edges, so it looks like a band and not like a plank.
  const half = (i, k) => (thick / 2) * (k === 0 || k === M ? 0.35 : 1)
  const [A, B] = [1, -1].map((s) => rows.map((r, i) => r.map((p, k) => p.clone().addScaledVector(normal(i, k), s * half(i, k)))))
  const tris = [], quad = (a, b, c, d) => tris.push([a, b, c], [a, c, d])
  for (let i = 0; i < N; i++) for (let k = 0; k < M; k++) { quad(A[i][k], A[i + 1][k], A[i + 1][k + 1], A[i][k + 1]); quad(B[i][k], B[i][k + 1], B[i + 1][k + 1], B[i + 1][k]) }
  for (let i = 0; i < N; i++) { quad(A[i][0], B[i][0], B[i + 1][0], A[i + 1][0]); quad(A[i][M], A[i + 1][M], B[i + 1][M], B[i][M]) }
  for (let k = 0; k < M; k++) { quad(A[0][k], A[0][k + 1], B[0][k + 1], B[0][k]); quad(A[N][k], B[N][k], B[N][k + 1], A[N][k + 1]) }
  return tris
}
const steps = (n) => Array.from({ length: n + 1 }, (_, i) => i / n)
// A band along a line, with its width across it. across: the direction of that width. It stays behind these bones.
function band(line, widths, across, thick, behind = []) {
  const curve = new CatmullRomCurve3(line), N = 22, M = 8
  const wide = (t) => { const s = t * (widths.length - 1), i = Math.min(Math.floor(s), widths.length - 2); return widths[i] + (widths[i + 1] - widths[i]) * (s - i) }
  return sheet(steps(N).map((t) => steps(M).map((u) => {
    const p = curve.getPoint(t).addScaledVector(across, (u - 0.5) * wide(t))
    for (const bone of behind) { const at = hit(bone, V(p.x, -72, p.z), V(0, -1, 0)); if (at && t > 0.04 && t < 0.96) p.y = Math.max(p.y, at.y + thick / 2 + 0.15) }
    return p
  })), thick)
}
const X = V(1, 0, 0), Z = V(0, 0, 1)

const transverse = band([V(-11, -87, 1480.5), V(-8, -84.2, 1480.5), V(0, -82.3, 1480.5), V(8, -84, 1480.5), V(10.6, -86.6, 1480.5)], [6, 6.5, 7, 6.5, 6], Z, 2, [AXIS])
save('cruciate-transverse', transverse)
save('cruciate-bands', [
  ...band([V(0, -82, 1483), V(0, -82.4, 1487), V(0, -84.6, 1493), V(0, -88.8, 1500.5)], [5, 5, 6, 7], X, 1, [AXIS]),
  ...band([V(0, -81.8, 1478), V(0, -82.2, 1472), V(0, -82.4, 1463)], [5, 5, 6], X, 1, [AXIS]),
])
const cord = (a, b, r) => {
  const way = b.clone().sub(a).normalize(), s = way.clone().cross(V(0, 1, 0)).normalize(), u = way.clone().cross(s), ring = steps(8).map((t) => steps(12).slice(0, 12).map((k) => a.clone().lerp(b, t).addScaledVector(s, Math.cos(k * 2 * Math.PI) * r * (1 + 0.25 * Math.abs(2 * t - 1))).addScaledVector(u, Math.sin(k * 2 * Math.PI) * r * (1 + 0.25 * Math.abs(2 * t - 1)))))
  const tris = []
  for (let i = 0; i < 8; i++) for (let k = 0; k < 12; k++) { const m = (k + 1) % 12; tris.push([ring[i][k], ring[i][m], ring[i + 1][m]], [ring[i][k], ring[i + 1][m], ring[i + 1][k]]) }
  for (let k = 1; k < 11; k++) tris.push([ring[0][0], ring[0][k + 1], ring[0][k]], [ring[8][0], ring[8][k], ring[8][k + 1]])
  return tris
}
save('alar', [...cord(V(-3.6, -88, 1485.6), V(-11, -86.6, 1494.6), 2.1), ...cord(V(3.2, -88, 1485.6), V(9.8, -86.6, 1494.6), 2.1)])
save('tectorial', band([V(0, -81, 1460), V(0, -79.8, 1468), V(0, -79.6, 1480), V(0, -80.4, 1488), V(0, -84.6, 1496.5), V(0, -88, 1503), V(0, -92, 1510.5)], [12, 13, 14, 14.5, 15, 18, 20], X, 1, [AXIS, OCCIPUT]))

// The two membranes, from edge to edge.
const highest = (x, ys) => ys.map((y) => hit(ATLAS, V(x, y, 1540), V(0, 0, -1))).filter(Boolean).reduce((m, p) => (p.z > m.z ? p : m))
const range = (a, b, s) => Array.from({ length: Math.round((b - a) / s) + 1 }, (_, i) => a + i * s)
const membrane = (xs, low, high) => sheet(xs.map((x) => { const a = low(x), b = high(x); return steps(7).map((t) => a.clone().lerp(b, t)) }), 0.8)
save('ao-front', membrane(range(-10, 10, 1), (x) => highest(x, range(-103, -92, 0.5)).setZ(highest(x, range(-103, -92, 0.5)).z - 0.6), (x) => { const p = hit(OCCIPUT, V(x, -97, 1470), V(0, 0, 1)); return p.setZ(p.z + 0.5) }))
const rim = (x) => { for (const y of range(-74, -30, 0.5)) { const p = hit(OCCIPUT, V(x, y, 1470), V(0, 0, 1)); if (p) return V(p.x, p.y + 0.8, p.z + 0.4) } }
save('ao-back', membrane(range(-13, 13, 1), (x) => { const p = highest(x, range(-70, -52, 0.5)); return p.setZ(p.z - 0.6) }, rim))

// The capsules of the zygapophysial joints, with those between atlas and axis, from C1 to the sacrum.
const COLUMN = ['FMA12519', 'FMA12520', 'FMA12521', 'FMA12522', 'FMA12523', 'FMA12524', 'FMA12525', 'FMA9165', 'FMA9187', 'FMA9209', 'FMA9248', 'FMA9922', 'FMA9945', 'FMA9968', 'FMA9991', 'FMA10014', 'FMA10037', 'FMA10059', 'FMA10081', 'FMA13072', 'FMA13073', 'FMA13074', 'FMA13075', 'FMA13076', 'FMA16202']
const pointsOf = (name) => { const { soup } = shape(name), seen = new Map(); for (let i = 0; i < soup.length; i += 3) seen.set([soup[i], soup[i + 1], soup[i + 2]].map((v) => v.toFixed(2)).join(), V(soup[i], soup[i + 1], soup[i + 2])); return [...seen.values()] }
const capsules = [], said = []
for (let i = 0; i + 1 < COLUMN.length; i++) {
  const [up, down] = [COLUMN[i], COLUMN[i + 1]], front = Math.min(...pointsOf(up).map((p) => p.y))
  for (const side of [1, -1]) {
    // Behind the bodies, and close to the other bone.
    const wanted = (list, other) => list.filter((p) => p.x * side > 4 && p.y > front + (i ? 17 : 6)).map((p) => [p, nearest(shape(other), p).at.distanceTo(p)]).sort((a, b) => a[1] - b[1])
    const [a, b] = [wanted(pointsOf(up), down), wanted(pointsOf(down), up)]
    const least = Math.min(a[0]?.[1] ?? 99, b[0]?.[1] ?? 99), close = [...a, ...b].filter(([, d]) => d < least + 1.5).map(([p]) => p)
    const middle = close.reduce((m, p) => m.add(p), V(0, 0, 0)).divideScalar(close.length), own = close.filter((p) => p.distanceTo(middle) < 11)
    said.push(`${i + 1}${side > 0 ? 'L' : 'R'} ${least.toFixed(1)} n${own.length} ${middle.toArray().map(Math.round)}`)
    if (own.length < 6) continue
    const hull = new ConvexGeometry(own.map((p) => p.clone().add(p.clone().sub(middle).normalize().multiplyScalar(0.7)))).getAttribute('position')
    for (let k = 0; k < hull.count; k += 3) capsules.push([0, 1, 2].map((j) => V(hull.getX(k + j), hull.getY(k + j), hull.getZ(k + j))))
  }
}
console.log(said.join(' | '))
save('facet-joints', capsules)
