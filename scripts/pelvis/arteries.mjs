// The arteries of the pelvis and buttock, drawn on the real internal iliac arteries of BodyParts3D 3.0. No model has all of
// them: Z-Anatomy has the main ones, but on its own iliac arteries. Courses: Moore Table 6.4 and "Pelvic Arteries",
// "Arteries of Gluteal and Posterior Thigh Regions", Table 6.8 (perineum), and Gray's 5, "Arteries". In the buttock they run
// beside the nerves of the same name. Left out until later: the branches of the internal pudendal artery to the genitals.
import { Vector3 } from 'three'
import { at } from '../abdomen/tools.mjs'
import { BLADDER, BONES, COC, COCCYX, d, EXT, FLOOR, from, HIP, INT, L, lay, LEV, MAX, MED, MIN, OBI, PIRI, RECTUM, root, SACRUM, SHORT, SIDES, SPH, SPINOUS, to, TUBEROUS } from './base.mjs'
import { appShape } from '../abdomen/tools.mjs'

const PLEXUS = appShape('pelvis', 'nerves', 'sacral-plexus')
// Beside a nerve that is drawn already: part of its way, moved by [x, y, z].
export const next = (line, by, [a, b] = [0, 1], s = 1) => { const n = line.pts.length - 1; return line.pts.slice(Math.round(a * n), Math.round(b * n) + 1).filter((_, i, l) => i % 3 === 0 || i === l.length - 1).map((p) => p.clone().add(new Vector3(by[0] * s, by[1], by[2])).toArray()) }
for (const [k, s] of SIDES) {
  const m = to(s), p = (l) => l.map(m), end = root(INT[s], m([24, -77, 881]), 1)
  // Superior gluteal: between the lumbosacral trunk and S1, out above the piriformis, then a branch to the gluteus maximus
  // and one between medius and minimus, with the nerve.
  const sg = d('superior-gluteal-arteries', `${k}1`, [end, ...p([[33, -72, 880], [44, -70.5, 876], [54, -66, 873], [62, -61.5, 874], [68, -57, 877]])], { r: [2.4, 2], out: BONES, tight: [PLEXUS, PIRI, MED], free: [5, 2] })
  const sup = d('superior-gluteal-arteries', `${k}2`, [at(sg, 1), ...lay(MED, p([[66, -45, 878], [68, -34, 888], [76, -28, 902], [88, -30, 916]]), 1.2)], { r: [1.3, 0.5], out: [HIP], tight: [MAX, MED], free: [3, 2] })
  d('superior-gluteal-arteries', `${k}3`, [from(sup, m([66, -42, 880])), ...lay(MED, p([[62, -31, 890], [60, -24, 902], [63, -20, 915]]), 1.2)], { r: [1, 0.4], out: [HIP], tight: [MAX, MED], free: [3, 2] })
  d('superior-gluteal-arteries', `${k}4`, [from(sup, m([66, -45, 878])), ...lay(MED, p([[74, -37, 868], [88, -38, 862], [102, -45, 858]]), 1.2)], { r: [1, 0.4], out: [HIP], tight: [MAX, MED, PIRI], free: [3, 2] })
  const N = (i) => L[`superior-gluteal-nerves/${k}${i}`]
  const deep = d('superior-gluteal-arteries', `${k}5`, [at(sg, 1), ...next(N(0), [0, 0.6, 2.6], [0.42, 0.97], s)], { r: [1.5, 0.5], out: [HIP], tight: [MED, MIN], free: [3, 3] })
  for (const [n, i] of [[6, 4], [7, 7], [8, 1]]) if (N(i)) { const way = next(N(i), [0, 0.6, 2.2], [0.08, 0.95], s); d('superior-gluteal-arteries', `${k}${n}`, [from(deep, way[0]), ...way], { r: [0.8, 0.35], out: [HIP], tight: [MED, MIN], free: [3, 3] }) }
  { const way = next(N(5), [0, 0.8, 2.2], [0.06, 0.95], s); d('superior-gluteal-arteries', `${k}9`, [from(sg, way[0]), ...way], { r: [1, 0.4], out: [HIP], tight: [MED, MIN], free: [3, 3] }) }

  // The anterior division goes on down, medial to the plexus. It ends as inferior gluteal and internal pudendal artery.
  const ig = d('inferior-gluteal-arteries', `${k}1`, [end, ...p([[27, -73, 868], [31, -66, 855], [36, -61, 846], [42, -56.5, 840], [48, -48, 834], [56, -40, 828], [61, -34, 821]])], { r: [2.3, 1.6], out: BONES, tight: [PLEXUS, PIRI, SPINOUS, TUBEROUS], free: [5, 2] })
  const G = (i) => L[`inferior-gluteal-nerves/${k}${i}`]
  for (const [n, i, a] of [[2, 6, 0.3], [3, 5, 0.08], [4, 4, 0.12], [5, 3, 0.05], [6, 10, 0.05], [7, 7, 0.05], [8, 8, 0.05]]) {
    const way = next(G(i), [1.6, -0.6, 1.6], [a, 0.96], s), near = Object.values(L).filter((l) => l.id.startsWith(`inferior-gluteal-arteries/${k}`)).map((l) => from(l, way[0])).reduce((x, y) => (new Vector3(...y).distanceTo(new Vector3(...way[0])) < new Vector3(...x).distanceTo(new Vector3(...way[0])) ? y : x))
    d('inferior-gluteal-arteries', `${k}${n}`, [near, ...way], { r: [1, 0.4], out: [...BONES, MED], tight: [MAX], free: [3, 3] })
  }
  // To the coccyx, and the long thin artery of the sciatic nerve.
  d('inferior-gluteal-arteries', `${k}10`, [from(ig, m([52, -44, 831])), ...p([[63, -42, 815], [69, -40, 795], [71.5, -40, 770], [71, -41, 745], [69.5, -44, 715], [67, -50, 690]])], { r: [0.7, 0.4], out: [...BONES, ...SHORT], tight: [MAX], free: [4, 1] })

  // Internal pudendal: out below the piriformis, round the ischial spine, back in through the lesser sciatic foramen.
  const P = L[`pudendal-nerves/1:${k}0`], way = next(P, [2.6, 0.6, 1.2], [0.05, 1], s)
  const ip = d('internal-pudendal-arteries', `${k}1`, [from(ig, m([36, -61, 846])), m([40, -54, 839]), ...way], { r: [1.5, 1], out: [HIP], tight: [OBI, SPINOUS, TUBEROUS, COC, LEV], free: [4, 1] })
  const ir = from(ip, m([44, -54, 798])), R = L[`pudendal-nerves/2:${k}rectal`]
  const r1 = d('inferior-rectal-arteries', `${k}1`, [ir, ...next(R, [0, 1.6, 1.4], [0.25, 0.97], s)], { r: [0.75, 0.45], out: [LEV, MAX], free: [3, 3] })
  for (const j of [2, 3]) { const w = next(L[`pudendal-nerves/2:${k}rectal${j}`], [0, 1.4, 1.4], [0.25, 0.97], s); d('inferior-rectal-arteries', `${k}${j}`, [from(r1, w[0]), ...w], { r: [0.5, 0.3], out: [LEV, MAX], free: [3, 3] }) }

  // Obturator: forward on the side wall, below its nerve, to the obturator canal.
  const O1 = L[`obturator-nerves/${k}low`]
  d('obturator-arteries', `${k}1`, [from(ig, m([29, -69, 861])), ...p([[37, -76, 850], [45, -86, 842], [47.5, -97, 836], [45, -107, 825]]), ...next(O1, [0, 1.4, -2.6], [0.72, 1], s)], { r: [1.2, 0.9], out: [HIP], tight: [OBI], free: [4, 3] })
  // Superior vesical: from the open first part of the umbilical artery, to the upper side of the bladder.
  const uv = d('superior-vesical-arteries', `${k}1`, [from(ig, m([26, -74, 871])), ...p([[33, -82, 860], [38, -91, 847], [37, -98, 836]])], { r: [1.4, 0.9], out: [OBI, HIP, INT[s]], tight: [BLADDER], free: [4, 1] })
  d('superior-vesical-arteries', `${k}2`, [at(uv, 1), ...lay(BLADDER, p([[31, -104, 829], [22, -114, 829], [12, -121, 828]]), 0.7)], { r: [0.8, 0.35], out: [HIP], tight: [BLADDER], free: [2, 2] })
  d('superior-vesical-arteries', `${k}3`, [at(uv, 0.92), ...lay(BLADDER, p([[29, -93, 833], [19, -95, 837], [8, -99, 838]]), 0.7)], { r: [0.8, 0.35], out: [HIP], tight: [BLADDER], free: [2, 2] })
  d('superior-vesical-arteries', `${k}4`, [at(uv, 0.8), ...lay(BLADDER, p([[31, -80, 829], [22, -75, 835], [12, -76, 838]]), 0.7)], { r: [0.7, 0.3], out: [HIP], tight: [BLADDER], free: [2, 2] })
  // Inferior vesical: to the fundus and neck.
  const iv = d('inferior-vesical-arteries', `${k}1`, [from(ig, m([33, -64, 851])), ...p([[33, -67, 838], [31, -68, 824]]), ...lay(BLADDER, p([[25, -67, 813], [18, -72, 803], [9, -80, 795]]), 0.7)], { r: [1, 0.4], out: [RECTUM, ...FLOOR], tight: [BLADDER], free: [4, 2] })
  d('inferior-vesical-arteries', `${k}2`, [from(iv, m([25, -67, 813])), ...lay(BLADDER, p([[17, -62, 813], [8, -60, 812]]), 0.7)], { r: [0.6, 0.3], out: [RECTUM], tight: [BLADDER], free: [2, 2] })
  // Middle rectal: to the lower half of the rectum.
  const mr = d('middle-rectal-arteries', `${k}1`, [from(ig, m([36, -61, 846])), ...p([[34, -56, 836], [30, -51, 824]]), ...lay(RECTUM, p([[20, -46, 814], [15, -36, 806]]), 0.7)], { r: [0.9, 0.35], out: FLOOR, tight: [RECTUM], free: [4, 2] })
  d('middle-rectal-arteries', `${k}2`, [from(mr, m([20, -46, 814])), ...lay(RECTUM, p([[15, -55, 804], [12, -61, 793]]), 0.7)], { r: [0.6, 0.3], out: [LEV], tight: [RECTUM], free: [2, 2] })

  // Lateral sacral: two of them, in front of the anterior rami. Small branches go into the sacral foramina.
  d('lateral-sacral-arteries', `${k}1`, [from(sg, m([27, -75, 880.5])), ...p([[23, -70, 885], [21, -62, 890.5], [20, -54.5, 893.5]])], { r: [0.9, 0.5], out: [SACRUM], lines: false, free: [3, 6] })
  const ls = d('lateral-sacral-arteries', `${k}2`, [from(sg, m([28, -74, 880.5])), ...p([[22, -62, 876.5], [16.5, -49, 871], [13.5, -36.5, 859], [12.5, -31.5, 846], [10, -30, 833], [5, -31.5, 822]])], { r: [1, 0.45], out: [SACRUM, COCCYX], tight: [PIRI], free: [3, 3] })
  ;[[[17.5, -51, 872], [16.5, -45, 879.5]], [[14, -38, 861], [15, -31.5, 866]], [[12.6, -32, 848], [14, -26.5, 846.5]]].forEach(([a, b], i) => d('lateral-sacral-arteries', `${k}${i + 3}`, [from(ls, m(a)), m([(a[0] + b[0]) / 2 + 0.6, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2]), m(b)], { r: [0.55, 0.4], lines: false, free: [1, 9] }))
}
// The superior rectal artery divides at S3. A branch goes down on each side of the rectum.
{
  const start = [13.5, -50.5, 871]
  const left = d('superior-rectal-artery', 'l1', [start, ...lay(RECTUM, [[19, -47, 862], [21, -41, 848], [20, -39, 834], [18.5, -40, 820], [14, -40, 806], [13.5, -48, 795]], 1)], { r: [1.1, 0.45], tight: [RECTUM], free: [1, 2] })
  const right = d('superior-rectal-artery', 'r1', [start, ...lay(RECTUM, [[18, -41, 859], [10, -27, 848], [-4, -25.5, 841], [-16, -29, 835], [-20, -38, 824], [-17.5, -43, 808], [-17, -50, 795]], 1)], { r: [1, 0.45], tight: [RECTUM], out: [SACRUM], free: [1, 2] })
  d('superior-rectal-artery', 'l2', [from(left, [21, -41, 846]), ...lay(RECTUM, [[17, -30, 838], [9, -27, 826], [6, -30, 812]], 1)], { r: [0.6, 0.35], tight: [RECTUM], out: [SACRUM, COCCYX], free: [2, 2] })
  d('superior-rectal-artery', 'r2', [from(right, [-20, -38, 824]), ...lay(RECTUM, [[-18, -50, 818], [-12, -56, 809], [-7, -61, 799]], 1)], { r: [0.6, 0.35], tight: [RECTUM], out: [BLADDER], free: [2, 2] })
}
// The end of the median sacral artery, down to the coccyx.
d('median-sacral-artery', 'low', [[-0.8, -33.4, 862], [-0.8, -30.8, 846], [-0.8, -31, 832], [-0.6, -32.6, 818], [-0.5, -35, 805]], { r: [0.9, 0.5], out: [SACRUM, COCCYX], free: [1, 1] })
