// The veins of the pelvis and buttock. They run with the arteries of the same name and end in the real internal iliac veins of
// BodyParts3D 3.0. Drawn: the venous plexuses on the bladder and around the rectum. Courses: Moore "Pelvic Veins",
// "Arterial Supply and Venous Drainage" of bladder and rectum, and "Venous and Lymphatic Drainage of Anal Canal".
import { DoubleSide, Ray, Vector3 } from 'three'
import { at } from '../abdomen/tools.mjs'
import { next } from './arteries.mjs'
import { BLADDER, BONES, COC, COCCYX, d, FLOOR, from, HIP, INTV, L, lay, LEV, MAX, MED, MIN, OBI, PIRI, RECTUM, root, SACRUM, SIDES, SPH, SPINOUS, to, tree, TUBEROUS } from './base.mjs'

const far = (a, b) => new Vector3(...a).distanceTo(new Vector3(...b))
// All pieces of an artery again, a little to the side. The first ends in the vein, the others in the piece they meet.
function along(id, artery, side, pieces, by, end, { grow = 1.15, ...o } = {}) {
  const [k, s] = side, own = []
  for (const n of pieces) {
    const a = L[`${artery}/${k}${n}`]
    if (!a) continue
    let way = next(a, by, [0, 1], s)
    if (!own.length) way = [end, ...way.slice(2)]
    else { const q = own.map((w) => from(w, way[0])).reduce((x, y) => (far(y, way[0]) < far(x, way[0]) ? y : x)); way = [q, ...way.slice(1)] }
    own.push(d(id, `${k}${n}`, way, { r: [a.R(0) * grow, Math.max(0.3, a.R(a.pts.length - 1) * grow)], free: [4, 3], ...o }))
  }
  return own
}
for (const side of SIDES) {
  const [k, s] = side, m = to(s), p = (l) => l.map(m), end = root(INTV[s], m([24.5, -65, 885]), 1)
  along('superior-gluteal-veins', 'superior-gluteal-arteries', side, [1, 2, 3, 4, 5, 6, 7, 8, 9], [0.6, 1.4, -3.4], end, { out: [HIP], tight: [MED, MIN, PIRI] })
  const ig = along('inferior-gluteal-veins', 'inferior-gluteal-arteries', side, [1, 2, 3, 4, 5, 6, 7, 8], [-1.8, 3, 0.6], root(INTV[s], m([24.5, -66, 883]), 1), { out: BONES, tight: [PIRI, SPINOUS, TUBEROUS, MAX] })
  const ip = along('internal-pudendal-veins', 'internal-pudendal-arteries', side, [1], [0.6, 1, 2.6], from(ig[0], m([35, -58, 848])), { out: [HIP], tight: [OBI, SPINOUS, TUBEROUS, COC, LEV] })[0]
  along('inferior-rectal-veins', 'inferior-rectal-arteries', side, [1, 2, 3], [0, 1.3, 1.7], from(ip, m([44, -53, 800])), { out: [LEV, MAX] })
  along('obturator-veins', 'obturator-arteries', side, [1], [-0.6, 1.2, -2.8], from(ig[0], m([29, -66, 862])), { out: [HIP], tight: [OBI] })
  const vv = along('vesical-veins', 'inferior-vesical-arteries', side, [1, 2], [0.4, 1.4, -2.2], from(ig[0], m([32, -62, 852])), { out: [RECTUM, LEV], tight: [BLADDER] })
  // The vesical venous plexus: a net around the lower half of the bladder.
  const net = [[[25, -66, 808], [30, -80, 808], [27, -95, 805], [18, -108, 803]], [[17, -74, 799], [24, -86, 800], [19, -99, 799]], [[30, -80, 808], [24, -86, 800], [13, -92, 795], [6, -89, 793]], [[27, -95, 805], [19, -99, 799], [10, -101, 798], [3, -97, 796]], [[9, -80, 794], [13, -92, 795], [10, -101, 798]], [[17, -74, 799], [9, -80, 794], [0, -84, 793]], [[33, -72, 815], [33, -90, 813], [27, -95, 805]]]
  net.forEach((l, i) => d('vesical-veins', `${k}net${i}`, i ? lay(BLADDER, p(l), 0.6) : [from(vv[0], m(l[0])), ...lay(BLADDER, p(l.slice(1)), 0.6)], { r: 0.6, tight: [BLADDER, LEV], out: [RECTUM], lines: false, free: [1, 1] }))
  along('middle-rectal-veins', 'middle-rectal-arteries', side, [1, 2], [0, 1.6, -2.2], from(ig[0], m([35, -58, 847])), { out: FLOOR, tight: [RECTUM] })
  // Lateral sacral veins, beside the arteries.
  along('lateral-sacral-veins', 'lateral-sacral-arteries', side, [2, 1, 3, 4, 5], [2.2, 0.8, -1.2], root(INTV[s], m([23, -66, 884]), 1), { out: [SACRUM, COCCYX], tight: [PIRI], lines: false })
  d('median-sacral-veins', `${k}1`, [...p([[2.6, -119.5, 936], [2.6, -110, 918], [2.6, -84, 896], [2.6, -52, 879], [2.6, -35, 865], [2.4, -31.5, 846], [2.2, -31.5, 832], [1.6, -33.5, 816]])], { r: [0.9, 0.5], out: [SACRUM, COCCYX], free: [2, 1] })
}
// The two median sacral veins join and end in the left common iliac vein.
d('median-sacral-veins', 'end', [[-0.3, -120.5, 937], [0.6, -122, 943], [2, -121.5, 948]], { r: 1.1, lines: false, free: [2, 3] })
for (const [k, s] of SIDES) d('median-sacral-veins', `${k}join`, [to(s)([2.6, -119.5, 936]), to(s)([1.6, -120, 936.6]), [-0.3, -120.5, 937.2]], { r: 0.95, lines: false, rounds: 0 })
// The superior rectal vein: its two branches on the sides of the rectum.
{
  const o = { tight: [RECTUM], out: [SACRUM, COCCYX], free: [1, 2] }, start = [15.5, -50.5, 868.5]
  d('superior-rectal-vein', 'l1', [start, ...lay(RECTUM, [[20, -44, 860], [20, -37, 847], [19, -35, 834], [16, -35, 820], [12, -36, 806], [11, -40, 794]], 1)], { ...o, r: [1.2, 0.5] })
  d('superior-rectal-vein', 'r1', [start, ...lay(RECTUM, [[17, -40, 855], [9, -27, 843], [-4, -25, 836], [-15, -30, 829], [-18, -36, 820], [-15, -39, 808], [-14, -40, 794]], 1)], { ...o, r: [1.1, 0.5] })
}
// The rectal venous plexus: around the end of the rectum and the anal canal. The internal one lies under the lining, the
// external one outside the muscular wall. Our organ is one hollow shape, so the internal one is drawn on it.
{
  const TOP = new Vector3(-0.6, -53, 782), ANUS = new Vector3(-0.6, -34.6, 759.7), down = ANUS.clone().sub(TOP), X = new Vector3(1, 0, 0), B = down.clone().normalize().cross(X).normalize()
  // The outside of a shape, seen from its own middle at that height: t 0 is the top of the anal canal, 1 the anus.
  const ring = (t, shape, lift) => {
    const c = TOP.clone().addScaledVector(down, t), hit = (dir) => shape.raycast(new Ray(c, dir), DoubleSide).map((h) => h.distance).sort((a, b) => a - b).at(-1) ?? 8
    for (let k = 0; k < 3; k++) for (const u of [X, B]) c.addScaledVector(u, (hit(u) - hit(u.clone().negate())) / 2)
    return (a) => { const u = X.clone().multiplyScalar(Math.cos(a)).addScaledVector(B, Math.sin(a)); return c.clone().addScaledVector(u, hit(u) + lift).toArray() }
  }
  const net = (k, shape, ts, n, lift, r) => {
    const rings = ts.map((t) => ring(t, shape, lift)), turn = (2 * Math.PI) / n, wave = (i, j) => (i + 0.5 * (j % 2) + 0.13 * Math.sin(5 * i + 3 * j)) * turn
    for (let i = 0; i < n; i++) {
      // Two veins from each knot to the next height, so they make meshes.
      for (const w of [0, 1]) d('rectal-venous-plexus', `${k}:${'ab'[w]}${i}`, rings.map((g, j) => g(wave(j % 2 && w ? i - 1 : i, j))), { r, lines: false, rounds: 0 })
    }
    // A ring where they come together.
    d('rectal-venous-plexus', `${k}:ring`, Array.from({ length: 25 }, (_, i) => rings.at(-1)((i / 24) * 2 * Math.PI + wave(0, ts.length - 1))), { r: 0.5, lines: false, rounds: 0 })
  }
  net(1, tree(RECTUM), [-0.5, -0.32, -0.14, 0.04, 0.24, 0.42], 9, 0.3, [0.42, 0.62])
  net(2, SPH, [0.5, 0.64, 0.78, 0.9], 10, 0.4, [0.4, 0.55])
}
