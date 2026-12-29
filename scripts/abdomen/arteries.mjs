// The arteries of the abdomen that are drawn along our own organs. Their trunks are real shapes of BodyParts3D 3.0:
// aorta, celiac trunk, common hepatic, splenic, superior mesenteric, renal and iliac arteries. Courses: Moore chapter 5,
// Tables 5.7 and 5.9 (stomach, liver, duodenum, pancreas, spleen, bowel), "Suprarenal glands"; Gray's 4, "Arterial supply".
import { appShape, soup4, treeOf, at, beside, draw, from, inside, known, nearest, on, over, shape } from './tools.mjs'
import { DoubleSide, Ray, Vector3 } from 'three'

export const A = {}
const near = (l, k) => at(l, k)
// The real trunks: others keep away from them, and branches start on them.
export const TRUNK = {
  aorta: known('aorta', [[10, -102, 1115], [10, -106, 1100], [9, -110, 1080], [9, -115, 1060], [8, -121, 1040], [7, -124, 1020], [7, -125, 1000], [6, -124, 980]], 8.5),
  cava: known('cava', [[-16, -116, 1198], [-15, -115, 1135], [-14, -116, 1100], [-12, -122, 1060], [-12, -124, 1040], [-11, -125, 1000], [-11, -123, 980]], 9),
  celiac: known('celiac', [[6, -112, 1083], [6, -119, 1080], [3, -133, 1082]], 3),
  hepatic: known('hepatic', [[2, -131, 1081], [-1, -139, 1085], [-6, -141, 1096], [-10, -142, 1100]], 2.2),
  splenic: known('splenic', [[2, -131, 1082], [5, -133, 1080], [16, -128, 1080], [21, -123, 1082], [31, -116, 1084], [41, -108, 1086], [53, -103, 1089], [63, -103, 1097], [72, -97, 1103], [76, -87, 1104]], 2.4),
  splenicVein: known('splenicVein', [[-4, -128, 1076], [15, -126, 1076], [23, -121, 1079], [36, -112, 1081], [52, -104, 1086], [66, -104, 1095], [78, -96, 1099], [93, -87, 1103]], 3),
  mesenteric: known('mesenteric', [[7, -117, 1069], [6, -119, 1064], [6, -131, 1058], [8, -140, 1053], [7, -149, 1046]], 2.6),
  mesentericVein: known('mesentericVein', [[-3, -128, 1066], [-4, -130, 1060], [-3, -138, 1052], [0, -148, 1045]], 3.5),
  renalLeft: known('renalLeft', [[8, -116, 1064], [10, -119, 1060], [20, -115, 1060], [29, -106, 1063], [35, -98, 1062], [40, -93, 1062], [47, -85, 1067]], 2.4),
  renalRight: known('renalRight', [[2, -114, 1057], [-5, -114, 1049], [-34, -94, 1056], [-41, -90, 1056], [-55, -82, 1054]], 2.4),
}
const gut = ['stomach', 'liver', 'duodenum', 'pancreas', 'spleen'], bowel = ['jejunum', 'ileum'], colon = ['colon', 'duodenum'], PSOAS = appShape('abdomen', 'muscles', 'psoas-major')
const d = (id, points, o) => (A[id] = draw(id, points, o))

// ---- Stomach. The curvatures are the edges of our own stomach.
const LESSER = over('stomach', [[4, -108, 1158], [19, -120, 1148], [29, -131, 1131], [30, -142, 1110], [18, -152, 1094], [-4, -154, 1096], [-16, -148, 1097]], 2.6)
export const GREATER = over('stomach', [[-14, -172, 1066], [8, -171, 1062], [24, -175, 1062], [40, -174, 1063], [56, -166, 1066], [72, -158, 1073], [88, -140, 1084], [104, -141, 1097], [113, -136, 1116]], 3, 8)
const HIGH = over('stomach', [[113, -136, 1116], [116, -128, 1135], [106, -120, 1160]], 3, 8)
const half = Math.round(LESSER.length * .62)
d('left-gastric-artery', [[3, -132, 1084], [6, -131, 1094], [9, -125, 1108], [11, -121, 1124], [10, -115, 1142], [7, -111, 1156], ...LESSER.slice(1, half)], { r: [1.7, .8], out: ['stomach', 'liver', 'aorta'], tight: ['pancreas'] })
const proper = d('hepatic-artery-proper/1', [[-10, -142, 1100], [-15, -144, 1107], [-21, -145, 1116], [-23, -144, 1123]], { r: [2.1, 1.9], out: ['duodenum', 'stomach', 'pancreas'], tight: ['liver'], free: [3, 5] })
d('right-gastric-artery', [near(proper, .15), [-15, -147, 1101], ...LESSER.slice(half - 1).reverse()], { r: [.9, .6], out: ['stomach', 'duodenum'], tight: ['liver'], free: [2, 3] })
// Into the liver: a left and a right one. The right one goes behind the common hepatic duct and gives the cystic artery.
d('hepatic-artery-proper/2', [[-23, -144, 1123], [-34, -134, 1121], [-46, -128, 1126]], { r: [1.5, 1.2], out: ['gallbladder'], free: [3, 9] })
d('hepatic-artery-proper/3', [[-23, -144, 1123], [-17, -147, 1127], [-6, -147, 1134]], { r: [1.5, 1.2], free: [3, 9] })
const gb = over('gallbladder', [[-44, -132, 1100], [-52, -129, 1092], [-62, -138, 1080], [-67, -150, 1070]], .9)
d('hepatic-artery-proper/4', [from(A['hepatic-artery-proper/2'], [-36, -133, 1121]), [-39, -130, 1112], ...gb], { r: [.8, .5], out: ['gallbladder', 'duodenum'], tight: ['liver'], free: [2, 2] })

// ---- Behind the first part of the duodenum, then between duodenum and pancreas.
const gd = d('gastroduodenal-artery', [[-10, -142, 1100], [-13, -136, 1097], [-16, -132, 1090], [-18, -136, 1080], [-19, -147, 1071], [-19, -152, 1064]], { r: [1.8, 1.4], out: ['duodenum', 'stomach'], tight: ['pancreas'], free: [3, 1] })
const end = near(gd, 1)
d('gastro-omental-arteries/right', [end, [-18, -162, 1061], ...GREATER.slice(0, -4)], { r: [1.2, .7], out: ['stomach', 'colon', 'duodenum'], tight: ['pancreas', 'jejunum'], free: [2, 2] })
const hilum = [[76, -87, 1104], [82, -96, 1112]]
d('gastro-omental-arteries/left', [from(TRUNK.splenic, [72, -97, 1103]), [82, -106, 1099], [96, -122, 1098], [107, -134, 1104], ...GREATER.slice(-5, -1).reverse()], { r: [1.1, .7], out: ['stomach', 'colon'], tight: ['spleen'], free: [2, 2] })
;[[[90, -103, 1164], [84, -96, 1130]], [[74, -90, 1170], [72, -88, 1132]], [[62, -83, 1164], [62, -84, 1130]], [[100, -108, 1150], [92, -104, 1126]]].forEach(([top, mid], i) => {
  const e = on('stomach', top, .8); d(`short-gastric-arteries/${i + 1}`, [[76, -88 - i, 1104], mid, e], { r: [.8, .5], tight: ['stomach', 'spleen'], free: [2, 2] })
})
// The spleen: branches at the hilum
;[[[84, -84, 1112], [92, -84, 1122]], [[84, -88, 1104], [96, -92, 1104]], [[82, -90, 1096], [92, -98, 1088]]].forEach(([m, e], i) => d(`splenic-artery/${i + 1}`, [[76, -87, 1104], m, e], { r: [1.6, 1], free: [2, 20] }))
// Two arches in the groove between the duodenum and the head of the pancreas, one in front and one behind.
const pd = { r: [.9, .7], out: ['duodenum'], tight: ['pancreas'], free: [2, 2] }
d('pancreaticoduodenal-arteries/1', [end, [-32, -149, 1068], [-44, -143, 1058], [-44, -146, 1040], [-34, -152, 1027]], pd)
d('pancreaticoduodenal-arteries/2', [near(gd, .35), [-25, -122, 1084], [-40, -115, 1072], [-46, -114, 1056], [-43, -120, 1040], [-32, -130, 1029]], pd)
const stem = d('pancreaticoduodenal-arteries/3', [from(TRUNK.mesenteric, [6, -129, 1059]), [-2, -128, 1050], [-8, -130, 1042]], { r: 1, tight: ['pancreas'], free: [2, 0] })
d('pancreaticoduodenal-arteries/4', [near(stem, 1), [-10, -143, 1036], [-20, -150, 1029], [-34, -152, 1027]], { ...pd, r: [.8, .7] })
d('pancreaticoduodenal-arteries/5', [near(stem, 1), [-18, -131, 1036], [-32, -130, 1029]], { ...pd, r: [.8, .7] })

// ---- Superior mesenteric artery: in front of the horizontal part of the duodenum, then in the root of the mesentery
// to the junction of ileum and cecum.
const sma = d('superior-mesenteric-artery', [[7, -149, 1046], [5, -156, 1034], [3, -161, 1020], [0, -154, 1005], [-6, -143, 990], [-16, -136, 970], [-29, -131, 950], [-42, -127, 936]], { r: [2.6, 1.3], out: ['duodenum', 'cava', 'aorta'], tight: bowel, free: [3, 0] })
const mid = d('middle-colic-artery/1', [near(sma, .02), [4, -153, 1047], [-2, -157, 1048]], { r: 1.4, tight: ['pancreas', 'colon'], free: [2, 0] })

// The artery along the inner side of the whole colon, 6 mm from it: beside the band to which its mesentery is attached.
const BAND = [[-68, -109, 928], [-70, -103, 941], [-72, -98, 968], [-70, -96, 996], [-70, -98, 1018], [-71, -103, 1038], [-66, -117, 1052], [-57, -134, 1054], [-44, -149, 1053], [-24, -162, 1053], [-4, -167, 1053], [18, -166, 1053], [38, -161, 1055], [57, -150, 1060], [66, -133, 1062], [70, -118, 1056], [69, -99, 1036], [61, -88, 1010], [60, -86, 993], [62, -90, 970], [66, -99, 942], [64, -109, 925], [51, -121, 902], [36, -116, 885], [21, -106, 874], [13, -94, 876]]
const INNER = BAND.map((p, i) => { const s = i < 6 ? [9, -5, 0] : i === 6 ? [7, 4, -6] : i < 14 ? [0, 9, -3] : i === 14 ? [-4, 7, -5] : i < 17 ? [-8, 3, -5] : i < 22 ? [-9, -4, 0] : [-4, 2, 9]; return p.map((v, k) => v + s[k]) })
const marginal = d('marginal-artery', INNER, { r: 1, out: ['colon', 'duodenum', 'leftKidney', 'rightKidney', 'gallbladder', 'pancreas'], tight: [...bowel, PSOAS], free: [1, 1], keep: .15, rounds: 70 })
export const toMarginal = (p) => from(marginal, p)
d('middle-colic-artery/2', [near(mid, 1), [-14, -158, 1048], [-34, -150, 1048], toMarginal([-44, -146, 1051])], { r: [1.2, .9], out: ['duodenum', 'colon'], tight: ['pancreas', 'jejunum'], free: [2, 2] })
d('middle-colic-artery/3', [near(mid, 1), [12, -156, 1050], [28, -154, 1052], toMarginal([38, -152, 1053])], { r: [1.2, .9], out: ['colon'], tight: ['pancreas', 'jejunum', 'duodenum'], free: [2, 2] })
const POST = ['cava', 'aorta', 'rightUreter', 'leftUreter']
const rc = d('right-colic-artery/1', [from(sma, [-4, -146, 996]), [-20, -136, 1000], [-40, -124, 999], [-54, -115, 998]], { r: [1.3, 1.1], out: [...POST, 'duodenum'], tight: bowel, free: [2, 1] })
d('right-colic-artery/2', [near(rc, 1), [-59, -112, 1010], toMarginal([-62, -106, 1026])], { r: .9, out: colon, tight: bowel, free: [1, 2] })
d('right-colic-artery/3', [near(rc, 1), [-59, -112, 988], toMarginal([-62, -104, 974])], { r: .9, out: colon, tight: bowel, free: [1, 2] })
const ic = d('ileocolic-artery/1', [from(sma, [-12, -138, 976]), [-26, -128, 966], [-41, -121, 950], [-52, -118, 938]], { r: [1.5, 1.2], out: [...POST, 'colon'], tight: bowel, free: [2, 1] })
d('ileocolic-artery/2', [near(ic, .8), [-55, -113, 952], toMarginal([-61, -108, 958])], { r: .9, out: ['colon'], tight: bowel, free: [1, 2] })
d('ileocolic-artery/3', [near(ic, 1), [-58, -116, 928], toMarginal([-59, -114, 928])], { r: .9, out: ['colon'], tight: bowel, free: [1, 2] })
d('ileocolic-artery/4', [near(ic, 1), on('colon', [-68, -112, 918], 1), on('colon', [-80, -112, 912], 1)], { r: [.9, .6], out: ['colon'], tight: bowel, free: [1, 2] })
d('ileocolic-artery/5', [near(ic, 1), [-48, -122, 936], near(sma, 1)], { r: .9, tight: bowel, free: [1, 1] })
// Behind the end of the ileum, then along the appendix in its small mesentery.
d('appendicular-artery', [near(ic, 1), [-56, -113, 918], [-58, -117, 904], [-61, -126, 897], [-51, -126, 897], [-42, -130, 902]], { r: [.8, .5], out: ['appendix', 'colon'], tight: bowel, free: [1, 1] })

// ---- To the small bowel: from the left side of the superior mesenteric artery, over the back of the loops. Each one
// ends on a loop, and neighbours are joined by arches, as in Moore Fig. 5.48.
const back = (x, z) => { let y = null; for (const n of bowel) for (const h of shape(n).raycast(new Ray(new Vector3(x, -60, z), new Vector3(0, -1, 0)), DoubleSide)) if (y === null || h.point.y > y) y = h.point.y; return y }
const LOOPS = [ // where they start on the trunk, and where they reach the loops: x and z
  [.05, 34, 1036], [.12, 52, 1026], [.2, 56, 1008], [.28, 58, 990], [.36, 56, 972], [.44, 54, 954], [.52, 50, 936], [.6, 42, 918], [.68, 32, 904], [.76, 18, 894], [.83, 2, 886], [.89, -14, 884], [.94, -30, 890], [.98, -44, 902],
]
const ends = LOOPS.map(([k, x, z], i) => {
  const y = back(x, z) ?? -130, s = near(sma, k), e = [x, y + 1.2, z], m = [(s[0] + e[0]) / 2, Math.max(s[1], y) + 5, (s[2] + e[2]) / 2 + 3]
  return d(`${i < 7 ? 'jejunal' : 'ileal'}-arteries/${i + 1}`, [s, m, e], { r: [1.3, .8], out: ['aorta', 'cava', 'leftUreter', 'rightUreter', 'duodenum'], tight: [...bowel, 'colon'], free: [2, 1] })
})
for (let i = 0; i + 1 < ends.length; i++) for (const [tier, k] of [[1, .62], ...(i > 4 ? [[2, .84]] : [])]) {
  const a = near(ends[i], k), b = near(ends[i + 1], k), out = near(ends[i], 1), o2 = near(ends[i + 1], 1), m = a.map((v, c) => (v + b[c]) / 2 + ((out[c] + o2[c]) / 2 - (v + b[c]) / 2) * .5)
  d(`${i < 7 ? 'jejunal' : 'ileal'}-arteries/arch${i + 1}-${tier}`, [a, m, b], { r: .8, out: ['duodenum', 'appendix'], tight: [...bowel, 'colon'], free: [1, 1] })
}

// ---- Inferior mesenteric artery, on the left of the aorta. Its course and that of its branches follow Z-Anatomy up to our colon.
const ima = d('inferior-mesenteric-artery', [[9, -127, 1008], [14, -132, 1000], [16, -133, 990], [15, -131, 972], [12, -127, 955]], { r: [2, 1.5], out: ['aorta', 'leftUreter'], tight: bowel, free: [3, 1] })
const lc = d('left-colic-artery/1', [from(ima, [14, -132, 1000]), [22, -129, 1002], [32, -122, 1006]], { r: [1.3, 1.1], out: ['leftUreter', 'aorta'], tight: ['jejunum', 'duodenum'], free: [2, 1] })
d('left-colic-artery/2', [near(lc, 1), [40, -118, 1016], [47, -113, 1032], [55, -108, 1045], toMarginal([61, -112, 1052])], { r: [1.1, .9], out: ['colon', 'leftKidney', 'duodenum'], tight: ['jejunum'], free: [1, 2] })
d('left-colic-artery/3', [near(lc, 1), [42, -114, 1000], toMarginal([52, -92, 990])], { r: [1, .8], out: ['colon', 'leftKidney', 'leftUreter', PSOAS], tight: bowel, free: [1, 2] })
;[[.55, [30, -122, 972], [45, -108, 958], [56, -98, 950]], [.8, [28, -120, 950], [44, -113, 932], [57, -110, 924]], [1, [24, -116, 930], [36, -116, 908], [46, -118, 899]]].forEach(([k, ...p], i) => d(`sigmoid-arteries/${i + 1}`, [near(ima, k), p[0], p[1], toMarginal(p[2])], { r: [1.1, .8], out: ['colon', 'leftUreter', PSOAS], tight: bowel, free: [2, 2] }))
d('superior-rectal-artery', [near(ima, 1), [6, -119, 938], [2, -108, 920], [0, -96, 902], [2, -84, 888], [4, -66, 876], [4, -50, 868]], { r: [1.5, 1.1], out: ['FMA14544', 'colon', 'cava'], tight: bowel, free: [1, 1] })

// The inferior phrenic arteries are those of BodyParts3D 4.0, moved up to our diaphragm (see abdomenParts.json).
const PHRENIC = treeOf(new Float32Array(['FJ3514', 'FJ3515', 'FJ3516', 'FJ3517', 'FJ3518', 'FJ3519', 'FJ3520', 'FJ3619', 'FJ3620', 'FJ3621', 'FJ3622', 'FJ3623', 'FJ3624', 'FJ3625', 'FJ3626'].flatMap((n) => [...soup4(n, [-2, 4, 18])])))
const phrenic = (p) => nearest(PHRENIC, new Vector3(...p)).at.toArray()
// ---- Suprarenal glands: from the inferior phrenic artery, the aorta and the renal artery (Moore, "Suprarenal glands").
for (const [side, s, mid1] of [['left', 1, [18, -90, 1100]], ['right', -1, [-20, -96, 1092]]]) {
  const gland = side + 'Adrenal', c = shape(gland).box.getCenter(new Vector3()), into = (x, y, z, l = .6) => on(gland, [c.x + x, c.y + y, c.z + z], l)
  d(`suprarenal-arteries/${side}-superior`, [phrenic(into(s * -4, -3, 24)), into(s * -2, -3, 20)], { r: .7, out: s < 0 ? ['liver'] : [], free: [1, 1], lines: false })
  d(`suprarenal-arteries/${side}-middle`, [[s > 0 ? 13 : 4, -106, 1078], mid1, into(s * -8, -6, 0)], { r: .7, out: ['cava', appShape('abdomen', 'bones', 'vertebra-l1')], free: [6, 1], lines: s > 0 })
  d(`suprarenal-arteries/${side}-inferior`, [s > 0 ? [29, -106, 1063] : [-33, -95, 1055.5], [s * 32, -92, 1072], into(s * -1, -8, -18)], { r: .7, free: [2, 1] })
}
