// The nerves of the pelvis and buttock. The branches of the sacral plexus follow the lines of Open3DModel (right side real,
// left side mirrored). Drawn after Moore, chapter 6 ("Pelvic Nerves", Tables 6.3 and 6.5) and Gray's 5, because no model
// has them: the inferior rectal nerves, the sacral sympathetic trunks with the ganglion impar, the hypogastric plexuses and
// nerves, and the pelvic splanchnic nerves. The nerve to the piriformis comes from Z-Anatomy.
// The pudendal nerve ends where its last branches leave the pudendal canal: those come later, with the reproductive organs.
import { at, known } from '../abdomen/tools.mjs'
import { BLADDER, BONES, COC, COCCYX, d, FLOOR, follow, from, INT, INTV, L, lay, LEV, MAX, MED, MIN, O, OBI, PIRI, RECTUM, SACRUM, SHORT, SIDES, SPH, SPINOUS, to, TUBEROUS, Z } from './base.mjs'
import { Vector3 } from 'three'
import { nearest, on, shape } from '../abdomen/tools.mjs'

const GLUTEI = [MAX, MED, MIN, PIRI]
// The sacral plexus and lumbosacral trunk are shapes of the model. Other lines keep away from their thick parts.
for (const [k, s] of SIDES) {
  const m = to(s)
  known(`plexus/${k}1`, [[34, -83, 905], [38, -81, 890], [43, -78, 875], [47, -74, 865], [51, -66, 853]].map(m), 2.6)
  known(`plexus/${k}2`, [[20.5, -54, 895], [26, -62, 888], [33, -68, 877], [42, -70, 866], [49, -66, 855]].map(m), 2.8)
  known(`plexus/${k}3`, [[15, -42, 881], [24, -48, 873], [33, -54, 864], [44, -59, 854], [50, -60, 848]].map(m), 2.4)
  known(`plexus/${k}4`, [[16, -30, 867], [25, -39, 857], [34, -48, 851], [44, -55, 846]].map(m), 1.6)
}
for (const side of SIDES) {
  const [k, s] = side, m = to(s), p = (l) => l.map(m)
  known(`sciatic/${k}`, O['Sciatic_nerve.r'][0].filter((p, i) => i % 3 === 0 && p[2] > 655).map((p) => m([-p[0], p[1], p[2]])), 5.5) // a real shape
  const pf = follow('posterior-femoral-cutaneous-nerves', O['Posterior_cutaneous_nerve_of_the_thigh.r'], ['1:' + k, s], [2, 0, 1], { low: 660, out: [...BONES, PIRI, ...SHORT], tight: [MAX], free: [4, 2] })
  follow('posterior-femoral-cutaneous-nerves', O['Inferior_clunial_br._of_Post._cutaneous_nerve_of_the_thigh.'], ['2:' + k, s], [1, 0, 2, 3], { join: pf, out: [MAX], free: [5, 2] })
  follow('superior-gluteal-nerves', O['Superior_gluteal_nerve.r'], side, [0, 9, 10, 1, 5, 4, 3, 7, 2, 6, 8], { out: BONES, tight: [MED, MIN, PIRI], thick: 1.15 })
  follow('inferior-gluteal-nerves', O['Inferior_gluteal_nerve.r'], side, [0, 11, 12, 6, 1, 2, 3, 4, 5, 7, 8, 9, 10], { out: [...BONES, PIRI, MED], tight: [MAX], thick: 1.15 })
  follow('nerves-to-obturator-internus', O['Nerve_to_obturator_internus_(and_superior_gemellus).r'], side, [0, 1, 2, 3, 5, 6], { out: [...BONES, ...SHORT], tight: [OBI, PIRI], thick: 1.1, free: [3, 14] })
  follow('nerves-to-quadratus-femoris', O['Nerve_to_quadratus_femoris.r'], side, [0, 3, 4, 1, 2], { out: BONES, thick: 1.1, free: [3, 14] })
  follow('nerves-to-piriformis', Object.fromEntries(Z['Nerve to piriformis muscle.l'].entries()), side, [0, 1], { out: [SACRUM], free: [4, 14] })
  const pu = follow('pudendal-nerves', O['Pudendal_nerve.r'], ['1:' + k, s], [0], { front: -92, out: [...BONES, OBI], tight: [LEV, COC, TUBEROUS], thick: 1.1, free: [2, 1] })[0]
  // The inferior rectal nerve leaves in the pudendal canal and crosses the ischio-anal fossa to the sphincter.
  const go = from(pu, m([44, -54, 797]))
  const ir = d('pudendal-nerves', `2:${k}rectal`, [go, ...p([[36, -47, 784], [25, -43, 776], [15, -43, 771.5]])], { r: [0.6, 0.4], out: [LEV, MAX], free: [3, 3] })
  d('pudendal-nerves', `2:${k}rectal2`, [from(ir, m([30, -45, 780])), ...p([[23, -51, 773], [14, -53, 767]])], { r: [0.45, 0.3], out: [LEV, MAX], free: [3, 3] })
  d('pudendal-nerves', `2:${k}rectal3`, [from(ir, m([29, -45, 779])), ...p([[21, -38, 771], [11, -33, 767]])], { r: [0.45, 0.3], out: [LEV, MAX], free: [3, 3] })
  follow('nerves-to-levator-ani', O['Nerve_to_Levator_ani_and_coccygeus.r'], side, [0, 3, 1, 2], { out: [COCCYX], tight: [LEV, COC], thick: 1.1, free: [3, 12] })
  follow('coccygeal-nerves', O['Coccygeal_nerve.r'], side, [0, 1], { out: [SACRUM, COCCYX], thick: 1.6 })
  // The rest of the obturator nerve: through the obturator canal, where it divides.
  const start = m([49.4, -96, 858])
  d('obturator-nerves', `${k}low`, [start, ...p([[48, -104, 842], [44, -112, 826], [41.5, -117.5, 814], [42.5, -116, 806]])], { r: [1.1, 1.15], out: [BONES[0]], tight: [OBI], free: [1, 5] })

  // The sympathetic trunk goes down on the sacrum, medial to its foramina. Both meet in front of the coccyx.
  const sy = d('sympathetic-trunks', `${k}low`, [...p([[13, -62.5, 890], [9, -59.5, 883], [6.5, -48, 875.5], [6, -36, 867], [7, -31, 856], [7.6, -30, 845], [6.5, -30, 832], [4, -31, 818]]), [-0.25, -33.6, 806]], { r: [0.7, 0.45], out: [SACRUM, COCCYX], free: [1, 1], rounds: 30 })
  for (const [i, [a, b]] of [[[8.5, -60, 882], 1.5], [[6.3, -45, 873], 1.3], [[6.6, -33, 860], 1.15], [[7.3, -30, 838], 1]].entries()) {
    const c = from(sy, m(a)), n = sy.pts.findIndex((q) => q.x === c[0] && q.z === c[2]), e = Math.max(1, n - 1), f = Math.min(sy.pts.length - 2, n + 1)
    const l = d('sympathetic-trunks', `${k}g${i + 1}`, [sy.pts[e].toArray(), sy.pts[n].toArray(), sy.pts[f].toArray()], { rounds: 0, lines: false }); l.R = (j) => (j === 0 || j === l.pts.length - 1 ? 0.5 : b)
  }
  for (const n of [1, 2, 3, 4]) follow('sympathetic-trunks', O['Sympathic_trunk.r'], side, [n], { join: [sy], lines: false, thick: 0.9, free: [3, 3], out: [SACRUM] })

  // Hypogastric nerve and inferior hypogastric plexus, on the side of the rectum.
  const h = d('hypogastric-plexuses', `2:${k}1`, [...[[3, -118.5, 926], [9, -111, 917]].map(m), ...p([[14, -98, 902], [18, -82, 886], [22, -68, 868], [25, -58, 852]])], { r: [1, 0.9], out: [SACRUM, RECTUM, INT[s], INTV[s], COLON_()], free: [3, 1] })
  const web = [[[25, -58, 852], [26, -52, 843], [25, -45, 832], [22.5, -42, 818]], [[25, -58, 852], [27, -60, 838], [26, -58, 824], [23, -56, 812]], [[26, -52, 843], [27, -57, 832], [25, -63, 820], [22, -65, 808]], [[25, -46, 834], [26, -52, 826], [24, -56, 816]], [[27, -60, 838], [28, -66, 830], [27, -70, 818], [22, -72, 806]], [[24.5, -43.5, 826], [22, -39, 816], [19.5, -38, 806]]]
  const ends = (l) => l.map((q, i) => (i === l.length - 1 && nearest(shape(BLADDER), new Vector3(...q)).d < .4 ? on(BLADDER, q, .4) : q)) // on the bladder, not in its wall
  web.forEach((l, i) => d('hypogastric-plexuses', `3:${k}${i}`, ends(i ? l.map(m) : [at(h, 1), ...l.slice(1).map(m)]), { r: 0.42, out: [RECTUM, BLADDER, LEV, COC], lines: false, free: [1, 1] }))
  // Pelvic splanchnic nerves: from the anterior rami of S2, S3 and S4 to that plexus.
  ;[[[24, -48.5, 872], [26, -50, 861], [26.5, -52, 850]], [[24, -38, 857], [26.5, -44, 849], [26.5, -50, 842]], [[21, -34, 846], [25, -40, 840], [25.5, -46, 835]]].forEach((l, i) => d('pelvic-splanchnic-nerves', `${k}${i + 2}`, l.map(m), { r: [0.6, 0.45], out: [RECTUM, SACRUM], tight: [PIRI, COC], free: [4, 3] }))
}
function COLON_() { return 'colon' }
// The superior hypogastric plexus: a flat net in front of L5 and the promontory, below the place where the aorta divides.
for (const [i, l] of [[[4, -128, 968], [3, -129, 950], [1, -124, 934], [3, -118.5, 926]], [[-3, -129, 966], [-4, -128, 948], [-1, -124, 933], [-3.5, -118.5, 926]], [[4, -128.5, 958], [-1, -129, 948], [-4, -126, 939]], [[-3.5, -128.5, 956], [1, -129, 945], [3, -124.5, 935]]].entries())
  d('hypogastric-plexuses', `1:${i}`, l, { r: 0.6, out: [SACRUM, 'FMA21388', 'FMA21387', 'FMA14766', 'FMA14765'], lines: false, free: [1, 1] })
