// The posterior rami, and the nerves of the skin of the back that come from them. No free model has them. Drawn around our own
// bones after Moore, chapter 2 (Figures 2.22 and 2.31), and Gray's for Students (Figures 2.42, 2.48, 8.73): each goes back beside the
// superior articular process and divides in a medial and a lateral branch. The skin gets the medial branches of C2 to C5 and T1 to T6,
// and the lateral branches of T7 to T12, L1 to L3 (over the iliac crest) and S1 to S3. The others end in the deep muscles.
import { DoubleSide, Ray, Vector3 } from 'three'
import { appShape, draw, nearest, shape } from '../abdomen/tools.mjs'
import { COLUMN } from './canal.mjs'
import { exitOf, X0 } from './cord.mjs'
import { put } from './out.mjs'

const V = (x, y, z) => new Vector3(x, y, z), P = (v) => v.toArray()
const RIBS = ['7987', '8012', '8039', '8148', '8093', '8202', '8256', '8310', '8391', '8472', '8532', '8534'].map((n) => `FMA${n}`)
const QL = appShape('back', 'muscles', 'quadratus-lumborum'), SKIN = shape('FMA7163'), OCCIPUT = 'FMA52735', HIPS = appShape('back', 'bones', 'hip-bones'), RIB = Array.from({ length: 12 }, (_, i) => appShape('back', 'bones', `rib-${i + 1}`))
const fromBehind = (t, x, z) => t.raycastFirst(new Ray(V(x, 400, z), V(0, -1, 0)), DoubleSide)?.point
export const under = (x, z, deep = 3.5) => fromBehind(SKIN, x, z).add(V(0, -deep, 0)) // just under the skin of the back
const boneBehind = (x, z, list) => list.map((t) => fromBehind(t, x, z)).filter(Boolean).reduce((m, p) => (p.y > m.y ? p : m), V(x, -999, z))
export const near = (z, m = 40) => [...COLUMN.map(shape), ...RIB].filter(({ box }) => box.min.z < z + m && box.max.z > z - m)
const MUSCLE = (id) => appShape('back', 'muscles', id)

export const nearestOf = (list, p) => list.reduce((m, q) => (q.distanceTo(p) < m.distanceTo(p) ? q : m))
export const RAMI = {}
function ramus(id, piece, points, r, more = {}) {
  const list = points.map(P), z = points.map((p) => p.z), box = near((Math.min(...z) + Math.max(...z)) / 2, (Math.max(...z) - Math.min(...z)) / 2 + 12)
  const line = draw(`${id}/${piece}`, list, { r, out: [...box, ...(more.out ?? [])], free: more.free ?? [3, 0.5], rounds: 60, keep: 0.1, lines: true })
  const step = Math.max(1, Math.round(7 / (line.length / (line.pts.length - 1)))), pick = line.pts.map((p, i) => [p, line.R(i)]).filter((_, i, l) => i % step === 0 || i === l.length - 1)
  put(id, piece, pick.map((p) => p[0]), pick.map((p) => p[1]))
  return line
}
const LEVELS = ['C4', 'C5', 'C6', 'C7', 'C8', ...Array.from({ length: 12 }, (_, i) => `T${i + 1}`), 'L1', 'L2', 'L3', 'L4', 'L5']
const spine = COLUMN.map(shape)
for (const side of [1, -1]) {
  const s = side > 0 ? 'L' : 'R'
  LEVELS.forEach((name, i) => {
    const number = +name.slice(1), part = name[0], head = { C: 1, T: 2, L: 3 }[part], F = exitOf(name, side), r = part === 'L' ? 0.8 : part === 'C' ? 0.7 : 0.6
    const start = V(F.x + side * 4, F.y + 0.8, F.z + 0.3)
    // Beside the superior articular process, to the back of the transverse processes.
    const gap = part === 'C' ? [24, 11, -3] : part === 'T' ? [21, 13, -5] : [25, 14, -9], split = V(side * gap[0] + X0, F.y + gap[1], F.z + gap[2])
    const stem = ramus('posterior-rami', `${head}:${name}${s}`, [start, V((start.x + split.x) / 2, start.y + gap[1] * 0.45, start.z + gap[2] * 0.5), split], [r, r * 0.9])
    const fork = stem.pts.at(-1), drop = part === 'C' ? 12 : part === 'T' ? 20 : 24
    // Medial: over the lamina to the side of the spinous process.
    const lamina = boneBehind(side * 8 + X0, fork.z - drop * 0.8, spine), skinMedial = (part === 'C' && number < 6) || (part === 'T' && number < 7)
    const medial = [fork, V(side * 13 + X0, Math.max(lamina.y, fork.y) + 2.5, fork.z - drop * 0.45), V(side * 7.5 + X0, lamina.y + 4, fork.z - drop * 0.85)]
    if (skinMedial) { const q = under(side * 13, fork.z - drop * 1.25), e = under(side * (part === 'C' ? 32 : 45), fork.z - drop * 1.7, 2.5); medial.push(V(side * 8, (lamina.y + q.y) / 2 + 3, fork.z - drop), q, e) }
    RAMI[`${name}${s}M`] = ramus('posterior-rami', `${head}:${name}${s}M`, medial, [r * 0.75, 0.35], { free: [2, 0.5] })
    // Lateral: between the columns of the erector spinae.
    const out = part === 'C' ? 34 : part === 'T' ? 46 : 48, at = boneBehind(side * out + X0, fork.z - drop, near(fork.z - drop, 5)), y = Math.max(at.y + 5, fork.y + (part === 'C' ? 5 : 14))
    const lateral = [fork, V(side * (gap[0] + 8), fork.y + 6, fork.z - drop * 0.35), V(side * out, y, fork.z - drop)]
    if (part === 'T' && number > 6) lateral.push(under(side * (out + 14), fork.z - drop * 1.7), under(side * (out + 38), fork.z - drop * 2.6, 2.5))
    if (part === 'L' && number < 4) { // the superior cluneal nerves, over the iliac crest
      const over = [84, 74, 58][number - 1], crest = Array.from({ length: 60 }, (_, k) => 1015 - k * 1.5).find((z) => fromBehind(HIPS, side * over, z)) ?? 985, top = fromBehind(HIPS, side * over, crest - 2)
      RAMI[`${name}${s}`] = ramus('superior-cluneal-nerves', `${name}${s}`, [fork, V(side * 34, fork.y + 16, fork.z - 13), V(side * (over - 14), top.y + 14, Math.min(crest + 22, fork.z - 16 - over * 0.15)), top.clone().add(V(0, 6, 3)), under(side * (over + 4), crest - 24), under(side * (over + 7 - number * 2), crest - 42, 2.5), under(side * (over + 11 - number * 4), crest - 60, 2.5), under(side * (over + 14 - number * 6), crest - 78, 2.5)], [0.8, 0.45], { out: [HIPS, QL] })
    } else RAMI[`${name}${s}`] = ramus('posterior-rami', `${head}:${name}${s}N`, lateral, [r * 0.8, 0.35], { free: [2, 0.5], out: part === 'L' || number > 10 ? [QL] : [] })
  })
  // C1, the suboccipital nerve: between the vertebral artery and the posterior arch of the atlas, into the triangle, to its muscles.
  const F = exitOf('C1', side), hub = V(side * 19, -56, 1484.5), one = ramus('suboccipital-nerves', s, [F.clone().add(V(side * 2, 0.5, 0)), V(side * 18, -65, 1485.3), hub], [0.7, 0.65])
  ;['rectus-capitis-posterior-major', 'rectus-capitis-posterior-minor', 'obliquus-capitis-superior', 'obliquus-capitis-inferior', 'semispinalis'].forEach((id, k) => {
    const aim = [V(side * 14, -47, 1482), V(side * 7, -45, 1488), V(side * 27, -54, 1492), V(side * 26, -56, 1472), V(side * 14, -34, 1487)][k], q = nearest(MUSCLE(id), aim).at
    ramus('suboccipital-nerves', `${s}${k}`, [one.pts.at(-1), one.pts.at(-1).clone().lerp(q, 0.5).add(V(0, 1.5, 0)), q], [0.5, 0.35], { free: [1.5, 1] })
  })
  // C2, the greater occipital nerve: around the lower edge of the obliquus capitis inferior, up under and then through the semispinalis.
  const oci = MUSCLE('obliquus-capitis-inferior'), edge = nearest(oci, V(side * 24, -56, 1452)).at, G = exitOf('C2', side), scalp = (x, z) => fromBehind(shape(OCCIPUT), x, z).add(V(0, 3, 0))
  const main = ramus('greater-occipital-nerves', s, [G.clone().add(V(side * 2, 2, -1)), V(side * 24, -66, 1461), edge.clone().add(V(0, 0.5, -2)), V(side * 20, -55, 1465), V(side * 15, -42, 1479), V(side * 17, -31, 1492), V(side * 20, -23.5, 1504), scalp(side * 22, 1516), scalp(side * 27, 1534)], [1.3, 1], { out: [oci, shape(OCCIPUT)], free: [2, 1] })
  ;[[22, 1565], [36, 1562], [44, 1545]].forEach(([x, z], k) => { const a = main.pts.at(-1); ramus('greater-occipital-nerves', `${s}${k}`, [a, scalp((a.x + side * x) / 2, (a.z * 1.1 + z * 0.9) / 2), scalp(side * x, z)], [0.75, 0.4], { out: [shape(OCCIPUT)], free: [1, 0.5] }) })
  ramus('greater-occipital-nerves', `${s}M`, [main.pts[Math.round(main.pts.length * 0.12)], V(side * 28, -62, 1452), nearest(MUSCLE('splenius'), V(side * 34, -55, 1445)).at], [0.6, 0.35], { free: [1.5, 1] })
  // C3, the third occipital nerve: over the joint between axis and C3, to the skin of the upper neck.
  const T = exitOf('C3', side)
  const third = ramus('third-occipital-nerves', s, [T.clone().add(V(side * 4, 1, 0)), V(side * 25, -68, 1441), V(side * 19, -58, 1445), V(side * 13, -48, 1457), V(side * 11, -41, 1469), under(side * 11, 1484), under(side * 12, 1497), under(side * 17, 1513, 3)], [0.8, 0.45], { out: [appShape('back', 'ligaments', 'facet-joints')] })
  ramus('posterior-rami', `1:C3${s}N`, [nearestOf(third.pts, V(side * 25, -68, 1441)), V(side * 30, -62, 1434), V(side * 35, -55, 1428)], [0.55, 0.35], { free: [1, 0.5] })
  // S1 to S3 leave through the posterior sacral foramina: the middle cluneal nerves. S4 to the coccygeal nerve reach the skin over the coccyx.
  ;[['S1', 22, -36, 914], ['S2', 18.5, -26, 890], ['S3', 18, -14, 870]].forEach(([name, x, y, z], k) => {
    const G = exitOf(name, side), hole = V(side * x + (side < 0 ? 0.5 : 0), y, z), skin = under(side * (34 + k * 2), z - 26)
    ramus('posterior-rami', `4:${name}${s}`, [G.clone().add(V(side * 2, 1.5, 0)), G.clone().lerp(hole, 0.6), hole.clone().add(V(0, 3, 0)), V(side * (x + 1), y + 7, z - 3)], [0.7, 0.55], { free: [60, 60] })
    const a = V(side * (x + 1), y + 7, z - 3)
    ramus('middle-cluneal-nerves', `${name}${s}`, [a, a.clone().lerp(skin, 0.5).add(V(0, 3, 0)), skin, under(side * (62 - k * 5), z - 44, 2.5)], [0.6, 0.4], { out: [HIPS, shape('FMA16202')] })
    ramus('posterior-rami', `4:${name}${s}M`, [a, V(side * 11, y + 9, z - 9)], [0.4, 0.3], { free: [1, 1] })
  })
  ;[['S4', 9, 838], ['S5', 7, 828], ['Co', 4, 820]].forEach(([name, x, z]) => { const G = exitOf(name, side); ramus('posterior-rami', `4:${name}${s}`, [G.clone().add(V(side * 1, 0.5, -1)), V(side * x, -12, z), under(side * (x + 7), z - 7, 3)], [0.4, 0.3], { free: [60, 60] }) })
}
