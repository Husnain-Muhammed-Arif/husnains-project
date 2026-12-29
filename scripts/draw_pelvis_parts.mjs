// Parts of the pelvic floor that no free model has well, drawn around our own anal canal (BodyParts3D 3.0) after
// Gray's 489 and Table 5.5, and Moore 1051 and 1056. Drawn, not measured:
//   sphincter-deep, -superficial, -subcutaneous: the external anal sphincter, around the lower two thirds of the anal
//     canal. Deep: a thick ring. Superficial: drawn out to the front and back, to its two anchors. Subcutaneous: a flat
//     disc around the anus. The models have only a thin wire here.
//   perineal-body: the knot of tissue in front of the anal canal, midway between the ischial tuberosities.
//   anococcygeal-ligament: from the back of the sphincter to the tip of the coccyx.
// Writes scripts/drawn/pelvis-*.stl (metres): node scripts/draw_pelvis_parts.mjs
import { writeFileSync } from 'node:fs'
import { DoubleSide, Ray, Vector3 } from 'three'
import { nearest, shape } from './abdomen/tools.mjs'

const RECTUM = 'FMA14544'
const V = (x, y, z) => new Vector3(x, y, z)
function save(name, tris) {
  const out = Buffer.alloc(84 + tris.length * 50)
  out.writeUInt32LE(tris.length, 80)
  tris.forEach((t, i) => t.forEach((p, k) => p.toArray().forEach((v, c) => out.writeFloatLE(v / 1000, 84 + i * 50 + 12 + k * 12 + c * 4))))
  writeFileSync(new URL(`drawn/pelvis-${name}.stl`, import.meta.url), out)
  console.log(name, tris.length, 'triangles')
}
const steps = (n) => Array.from({ length: n + 1 }, (_, i) => i / n)

// The middle of the anal canal, from the end of the rectum to the anus, and the two directions across it.
const TOP = V(-0.6, -53, 782), ANUS = V(-0.6, -34.6, 759.7)
const LONG = TOP.distanceTo(ANUS)
const DOWN = ANUS.clone().sub(TOP).normalize(), SIDE = V(1, 0, 0), BACK = DOWN.clone().cross(SIDE).normalize()
if (BACK.y < 0) BACK.negate()
// How far the wall of the canal is from its middle, at a height t (0 to 1) and an angle (0 is left, a quarter is back).
function wall(t, angle) {
  const way = SIDE.clone().multiplyScalar(Math.cos(angle)).addScaledVector(BACK, Math.sin(angle))
  const hits = shape(RECTUM).raycast(new Ray(TOP.clone().lerp(ANUS, Math.min(t, 0.96)), way), DoubleSide)
  return hits.length ? Math.max(...hits.map((h) => h.distance)) : 7
}
// A ring of muscle from height a to b. thick: how thick at an angle. Fine ridges run around it, as its fibers do.
function ring(a, b, thick, seed) {
  const N = 14, M = 56, rows = []
  const smooth = (t) => { const raw = steps(M).slice(0, M).map((k) => wall(t, k * 2 * Math.PI)); return raw.map((_, i) => [-3, -2, -1, 0, 1, 2, 3].reduce((s, d) => s + raw[(i + d + M) % M], 0) / 7) }
  for (const u of steps(N)) {
    const t = a + (b - a) * u, inner = smooth(t), middle = TOP.clone().lerp(ANUS, t)
    const round = Math.sqrt(1 - (2 * u - 1) ** 6) // thinner at its two edges
    rows.push(inner.map((r, i) => {
      const angle = (i / M) * 2 * Math.PI, way = SIDE.clone().multiplyScalar(Math.cos(angle)).addScaledVector(BACK, Math.sin(angle))
      const ridge = 0.22 * Math.sin(u * 31 + 1.3 * Math.sin(angle * 2 + seed)) * round
      return [middle.clone().addScaledVector(way, r + 0.25), middle.clone().addScaledVector(way, r + 0.45 + thick(angle) * round + ridge)]
    }))
  }
  const tris = [], quad = (p, q, r, s) => tris.push([p, q, r], [p, r, s])
  for (let i = 0; i < N; i++) for (let k = 0; k < M; k++) {
    const l = (k + 1) % M
    quad(rows[i][k][1], rows[i + 1][k][1], rows[i + 1][l][1], rows[i][l][1])
    quad(rows[i][k][0], rows[i][l][0], rows[i + 1][l][0], rows[i + 1][k][0])
  }
  for (let k = 0; k < M; k++) { const l = (k + 1) % M; quad(rows[0][k][0], rows[0][k][1], rows[0][l][1], rows[0][l][0]); quad(rows[N][k][0], rows[N][l][0], rows[N][l][1], rows[N][k][1]) }
  return tris
}
const point = (angle, power) => Math.abs(Math.sin(angle)) ** power
save('sphincter-deep', ring(0.3, 0.545, () => 4.2, 1))
save('sphincter-superficial', ring(0.55, 0.785, (a) => 3.2 + 5 * point(a, 9), 2.4))
save('sphincter-subcutaneous', ring(0.79, 1.02, () => 4.6, 4))

// The perineal body: a lump just in front of the superficial part, with an uneven surface, kept out of the canal.
{
  const t = 0.62, middle = TOP.clone().lerp(ANUS, t).addScaledVector(BACK, -(wall(t, -Math.PI / 2) + 9.5)), N = 16, M = 28
  const at = (i, k) => {
    const h = (i / N) * Math.PI, a = (k / M) * 2 * Math.PI, rough = 1 + 0.05 * Math.sin(3 * a + 5 * h) * Math.sin(h)
    const p = middle.clone().addScaledVector(SIDE, Math.sin(h) * Math.cos(a) * 8 * rough).addScaledVector(BACK, Math.sin(h) * Math.sin(a) * 4.5 * rough).addScaledVector(DOWN, -Math.cos(h) * 5.5 * rough)
    const n = nearest(shape(RECTUM), p)
    return n.d < 0.4 ? n.at.clone().addScaledVector(n.out, 0.4) : p
  }
  const tris = []
  for (let i = 0; i < N; i++) for (let k = 0; k < M; k++) { const [a, b, c, d] = [at(i, k), at(i + 1, k), at(i + 1, k + 1), at(i, k + 1)]; if (i) tris.push([a, b, d]); if (i < N - 1) tris.push([b, c, d]) }
  save('perineal-body', tris)
}

// The anococcygeal ligament: a band, wide at the sphincter and narrow at the coccyx.
{
  const t = 0.68, from = TOP.clone().lerp(ANUS, t).addScaledVector(BACK, wall(t, Math.PI / 2) + 5.5), to = V(-0.6, -25.5, 792.5), N = 16, M = 10
  const line = to.clone().sub(from).normalize(), up = line.clone().cross(SIDE).normalize()
  const at = (i, k, s) => {
    const u = i / N, w = (k / M - 0.5) * (9 - 3.5 * u), edge = 1 - (2 * k / M - 1) ** 4
    return from.clone().lerp(to, u).addScaledVector(SIDE, w).addScaledVector(up, s * (0.35 + 1.1 * edge + 0.12 * Math.sin(k * 2.4) * edge) + 1.2 * Math.sin(u * Math.PI))
  }
  const tris = [], quad = (p, q, r, s) => tris.push([p, q, r], [p, r, s])
  for (let i = 0; i < N; i++) for (let k = 0; k < M; k++) { quad(at(i, k, 1), at(i + 1, k, 1), at(i + 1, k + 1, 1), at(i, k + 1, 1)); quad(at(i, k, -1), at(i, k + 1, -1), at(i + 1, k + 1, -1), at(i + 1, k, -1)) }
  for (let i = 0; i < N; i++) { quad(at(i, 0, 1), at(i, 0, -1), at(i + 1, 0, -1), at(i + 1, 0, 1)); quad(at(i, M, 1), at(i + 1, M, 1), at(i + 1, M, -1), at(i, M, -1)) }
  for (let k = 0; k < M; k++) { quad(at(0, k, 1), at(0, k + 1, 1), at(0, k + 1, -1), at(0, k, -1)); quad(at(N, k, 1), at(N, k, -1), at(N, k + 1, -1), at(N, k + 1, 1)) }
  save('anococcygeal-ligament', tris)
}
console.log('canal', LONG.toFixed(1), 'mm')
