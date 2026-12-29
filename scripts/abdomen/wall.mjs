// The vessels and nerves of the body wall. Z-Anatomy has most of them, and its muscles are the ones in the app. But its kidneys,
// bowel and great vessels are not ours. So its lines are followed, start on our vessels, and go round our organs.
// What it does not have is drawn after Moore 5: "Nerves of Posterior Abdominal Wall", "Innervation of Abdominal Viscera"
// (Figs. 5.87 to 5.89), "Vessels of Posterior Abdominal Wall", "Vasculature of Anterolateral Abdominal Wall".
import { readFileSync } from 'node:fs'
import { Vector3 } from 'three'
import { appShape, at, draw, from, known, nearest, on, over, shape } from './tools.mjs'
import { A, TRUNK } from './arteries.mjs'
import { N } from './veins.mjs'

const Z = JSON.parse(readFileSync(new URL('../../assets-src/abdomen-z.json', import.meta.url))).lines
export const W = {}
const PS = appShape('abdomen', 'muscles', 'psoas-major')
const GUT = ['colon', 'ileum', 'jejunum', 'duodenum', 'rightKidney', 'leftKidney', 'liver'], SPINE = ['l1', 'l2', 'l3', 'l4', 'l5'].map((k) => appShape('abdomen', 'bones', `vertebra-${k}`))
const SAC = appShape('abdomen', 'bones', 'sacrum')
const M = (id) => appShape('abdomen', 'muscles', id)
const d = (id, pts, o) => (W[id] = draw(id, pts, o)), dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])
const cutLine = (l, low, high = 9999) => { const out = []; l.forEach((p, i) => { const q = l[i - 1]; if (q) for (const z of [high, low]) if ((q[2] - z) * (p[2] - z) < 0) { const t = (z - q[2]) / (p[2] - q[2]); out.push(p.map((v, k) => q[k] + (v - q[k]) * t)) } if (p[2] >= low && p[2] <= high) out.push(p) }); return out }
// The lines of a piece of Z-Anatomy, one after the other. A branch starts where its line meets one drawn before.
export function follow(id, names, { side = '', low = 0, high, r, root, join = [], pick, extra = [], ...o } = {}) {
  const own = [...join]
  let n = 0
  for (const name of [names].flat()) for (const [i, raw] of Z[name + side].entries()) {
    if (pick && !pick(i, raw)) continue
    let l = cutLine(raw, low, high).map((p) => p.slice(0, 3)); if (l.length < 2) continue
    if (n === 0 && root) { const s = typeof root === 'function' ? root(l[0], l) : root; l[0] = s }
    else if (root && pick === undefined && o.each) { l[0] = root(l[0], l) }
    else for (const e of [0, l.length - 1]) { let best = null; for (const w of own) { const q = from(w, l[e]); if (!best || dist(q, l[e]) < dist(best, l[e])) best = q } if (best && dist(best, l[e]) < 9) l[e] = best }
    if (o.tail) l.push(o.tail(l.at(-1)))
    const rr = r ?? Math.max(.5, Math.abs(raw[0][3])); n++; let k = 1; while (W[`${id}/${side.slice(1)}${k}`]) k++
    own.push(d(`${id}/${side.slice(1)}${k}`, l, { r: rr, out: GUT, tight: SPINE, ...o }))
  }
  return own
}
const surface = (file, p) => { const q = nearest(shape(file), new Vector3(...p)); return q.at.addScaledVector(q.out, -1.4).toArray() }
const SIDES = ['.l', '.r'], sg = (s) => (s === '.l' ? 1 : -1)
export const EXT = { '.l': 'FMA18807', '.r': 'FMA18806' }, EXTV = { '.l': 'FMA18886', '.r': 'FMA18885' }, INT = { '.l': 'FMA18810', '.r': 'FMA18809' }, INTV = { '.l': 'FMA18888', '.r': 'FMA18887' }, COMV = { '.l': 'FMA21388', '.r': 'FMA21387' }
const IL = [...Object.values(EXT), ...Object.values(EXTV)], GREAT = ['aorta', 'cava']

// ---- Nerves first: they lie deepest, and the vessels go round them.
for (const s of SIDES) {
  const x = sg(s), t = { side: s, tight: SPINE, rounds: 40 }
  const ih = follow('iliohypogastric-nerves', 'Iliohypogastric nerve', { ...t, r: .9 })
  follow('ilio-inguinal-nerves', 'Ilio-inguinal nerve', { ...t, r: .8, low: 846, join: ih })
  const lf = follow('lateral-femoral-cutaneous-nerves', 'Lateral femoral cutaneous nerve', { ...t, r: .9, low: 868, pick: (i) => i === 0, out: [...GUT, M('transversus-abdominis')] })
  const fem = follow('femoral-nerves', 'Femoral nerve', { ...t, r: 1.6, low: 852, join: lf })
  const gf = follow('genitofemoral-nerves', 'Genitofemoral nerve', { ...t, r: .8, join: fem })
  // The subcostal nerve below the 12th rib, and the end of the iliohypogastric nerve: between the transversus abdominis and
  // the internal oblique to the front.
  const T = M('transversus-abdominis'), layer = (l) => l.map((p) => { const q = nearest(T, new Vector3(...p)); return q.at.addScaledVector(q.out, .7).toArray() })
  d(`subcostal-nerves/${s.slice(1)}1`, [[x * 13, -52, 1083], [x * 26, -52, 1080], [x * 36, -43, 1072], [x * 46, -41, 1060], [x * 56, -43, 1047], [x * 68, -50, 1026], ...layer([[92, -66, 1004], [112, -88, 980], [122, -112, 958], [122, -136, 940], [104, -158, 922], [78, -168, 912]].map(([a, b, c]) => [x * a, b, c])), [x * 56, -173, 907], [x * 30, -176, 904]], { r: .9, out: ['liver', 'colon', 'rightKidney', 'leftKidney'], tight: SPINE, rounds: 30, free: [8, 1] })
  d(`iliohypogastric-nerves/${s.slice(1)}end`, [at(ih[0], 1), ...layer([[120, -128, 940], [116, -146, 918], [98, -158, 898], [74, -163, 884]].map(([a, b, c]) => [x * a, b, c])), [x * 50, -164, 876], [x * 32, -165, 870]], { r: .7, rounds: 30, free: [2, 1] })
  // The genital branch ends at the deep inguinal ring here.
  follow('genitofemoral-nerves', 'Genital branch of genitofemoral nerve', { ...t, side: s, r: .6, low: 874, join: gf, out: [...GUT, ...IL], sub: 'g' })
  W[`genitofemoral-nerves/${s.slice(1)}1`] && d(`genitofemoral-nerves/${s.slice(1)}femoral`, cutLine(Z['Femoral branch of genitofemoral nerve' + s][0], 852).map((p, i) => (i ? p.slice(0, 3) : at(gf[0], 1))), { r: .6, out: [...GUT, ...IL], tight: SPINE, rounds: 40 })
  const ob = follow('obturator-nerves', 'Obturator nerve', { ...t, r: 1.1, low: 858, join: [...fem, ...lf], out: [...GUT, ...IL, INT[s], INTV[s]] })
  // L4 and L5 join and go over the ala of the sacrum into the pelvis.
  d(`lumbosacral-trunks/${s.slice(1)}1`, [Z['Obturator nerve' + s].at(-1)[1].slice(0, 3), [x * 37, -76, 955], [x * 38, -73, 935], [x * 38, -66, 912], [x * 36, -54, 892]], { r: 1.6, out: [SAC, INT[s], INTV[s]], tight: [...SPINE, 'colon'], free: [8, 1], rounds: 60 })
  d(`lumbosacral-trunks/${s.slice(1)}2`, [[x * 24, -66, 938], [x * 31, -68, 928], from(W[`lumbosacral-trunks/${s.slice(1)}1`], [x * 38, -66, 912])], { r: 1.4, out: [SAC], tight: SPINE, free: [6, 4], rounds: 40 })
}

// The nerves between the ribs lie above their vessels in Z-Anatomy. In the costal groove the order is vein, artery, nerve
// (Moore 4, "Vasculature of Thoracic Wall"). So where the artery runs, the nerve goes just below it. It starts at the same
// place, and its front end, where no artery runs, stays where it was. The first two run on the inside of their rib: not moved.
for (const s of SIDES) {
  const dense = (l) => { const o = []; for (let i = 1; i < l.length; i++) { const a = new Vector3(...l[i - 1]), b = new Vector3(...l[i]), n = Math.max(1, Math.round(a.distanceTo(b) / 2)); for (let k = 0; k < n; k++) o.push(a.clone().lerp(b, k / n)) } o.push(new Vector3(...l.at(-1))); return o }
  const art = Z['Posterior intercostal arteries' + s].flatMap(dense)
  Z['Intercostal nerves' + s].forEach((raw, i) => {
    const p = dense(raw.map((q) => q.slice(0, 3))), n = p.length, first = Math.max(...raw.map((q) => q[2])) > 1346
    let move = p.map((q) => { const a = art.reduce((m, w) => (w.distanceToSquared(q) < m.distanceToSquared(q) ? w : m)); return a.distanceTo(q) < 9 ? a.clone().add(new Vector3(0, 0, -2.2)).sub(q) : null })
    if (first) move = move.map(() => new Vector3())
    let held = new Vector3(), far = 0
    move = move.map((m) => { if (m) { held = m; far = 0; return m } far += 2; return held.clone().multiplyScalar(Math.max(0, 1 - far / 45)) })
    for (let k = 0; k < 25; k++) move = move.map((m, j) => (j ? m.clone().add(move[j - 1]).add(move[Math.min(n - 1, j + 1)]).divideScalar(3) : new Vector3()))
    const l = d(`intercostal-nerves/${s.slice(1)}${i}`, [p[0].toArray(), p.at(-1).toArray()], { rounds: 0, lines: false, r: .5 }); l.pts = p.map((q, j) => q.clone().add(move[j])); l.length = l.pts.length * 2; l.R = (j) => .95 - .55 * j / n
  })
}

// Sympathetic trunks: from the chest behind the medial arcuate ligament, along the medial border of the psoas in front of the
// lumbar vertebrae, the right one behind the vena cava, the left one beside the aorta, over the edge of the pelvis. Four ganglia.
for (const s of SIDES) {
  const x = sg(s), top = Z['Sympathetic trunk' + s][0].filter((p) => p[2] < 1200).at(-1).slice(0, 3)
  const way = s === '.l' ? [[17, -92, 1062], [19, -99, 1040], [21, -102, 1015], [21, -103, 985], [20, -100, 958], [19, -93, 938]] : [[-17, -90, 1062], [-19, -98, 1040], [-21, -102, 1015], [-21, -103, 985], [-20, -100, 958], [-19, -93, 938]]
  const l = d(`sympathetic-trunks/${s.slice(1)}1`, [top, ...way, [x * 19, -78, 915], [x * 13, -62.5, 890]], { r: .7, out: [...GREAT, ...SPINE, appShape('abdomen', 'bones', 'sacrum')], tight: [PS], free: [6, 1] })
  ;[1050, 1024, 996, 962].forEach((z, i) => { // a ganglion: 9 mm long and 2 mm half thick
    const p = l.pts.reduce((m, q) => (Math.abs(q.z - z) < Math.abs(m.z - z) ? q : m)), k = l.pts.indexOf(p), a = l.pts[k - 1], b = l.pts[k + 1], u = b.clone().sub(a).normalize()
    d(`sympathetic-trunks/${s.slice(1)}g${i + 1}`, [-5, -2.5, 0, 2.5, 5].map((m) => p.clone().addScaledVector(u, m).toArray()), { rounds: 0, lines: false }); W[`sympathetic-trunks/${s.slice(1)}g${i + 1}`].R = (j) => .7 + 1.4 * Math.sin(Math.PI * j / (W[`sympathetic-trunks/${s.slice(1)}g${i + 1}`].pts.length - 1))
  })
}

// Celiac ganglia, one on each side of the celiac trunk, joined above and below it; the superior mesenteric ganglion below.
const bulb = (id, pts, r) => { const l = d(id, pts, { rounds: 0, lines: false }); l.R = (j) => .8 + r * Math.sin(Math.PI * j / (l.pts.length - 1)); return l }
const gl = bulb('celiac-ganglia/left', [[15, -117, 1094], [17, -119, 1087], [17, -120, 1080], [15, -121, 1072]], 2.4)
const gr = bulb('celiac-ganglia/right', [[-1, -116, 1094], [-2.5, -118, 1088], [-2.5, -119, 1081], [-1, -119, 1074]], 1.9)
const net = (n, pts, r = .6) => d(`celiac-ganglia/${n}`, pts, { r, rounds: 0, lines: false })
net('above', [at(gl, .15), [11, -121, 1093], [6, -122, 1092], [2, -120, 1093], at(gr, .15)]); net('below', [at(gl, .8), [12, -124, 1075], [7, -125, 1074], [3, -123, 1075], at(gr, .8)])
const sm = bulb('celiac-ganglia/mesenteric', [[2, -122, 1069], [6, -124, 1072], [10, -123, 1069]], 1.4)
net('m1', [at(gl, 1), [13, -122, 1070], at(sm, 1)]); net('m2', [at(gr, 1), [0, -121, 1071], at(sm, 0)])
// Along the first part of the arteries
net('p1', [at(gl, .5), [12, -126, 1082], [8, -131, 1084], [4, -135, 1084]], .5); net('p2', [at(gr, .5), [1, -126, 1080], [0, -134, 1082], [-2, -138, 1088]], .5)
net('p3', [at(sm, .3), [3, -128, 1062], [4, -137, 1056], [4, -147, 1048]], .5); net('p4', [at(sm, .7), [9.5, -127, 1061], [11, -138, 1055], [10.5, -148, 1046]], .5)

// Splanchnic nerves: greater from the ganglia of T5 to T9, lesser of T10 and T11, least of T12. Down the sides of the
// thoracic vertebrae, through the crura.
for (const s of SIDES) {
  const x = sg(s), trunk = Z['Sympathetic trunk' + s][0].map((p) => new Vector3(...p)), T = (z) => trunk.reduce((m, q) => (Math.abs(q.z - z) < Math.abs(m.z - z) ? q : m)).toArray(), g = s === '.l' ? gl : gr, k = s.slice(1)
  const body = (z, f) => [x * (17 + f * -2) + 1, -48 - f * 14 - Math.max(0, 1230 - z) * .12, z] // on the side of the vertebral body
  const G = d(`splanchnic-nerves/${k}1`, [T(1286), body(1262, .3), body(1238, .7), body(1212, 1), body(1180, 1.4), body(1150, 1.9), [x * 16 + 2, -90, 1122], [x * 14 + 5, -107, 1102], at(g, .25)], { r: .9, out: ['chest-aorta'].flatMap(() => ['aorta']), free: [2, 14], tight: [] })
  for (const [i, z] of [[2, 1264], [3, 1240], [4, 1217], [5, 1194]]) d(`splanchnic-nerves/${k}${i}`, [T(z), body(z - 9, .35), from(G, body(z - 22, .8))], { r: .5, free: [2, 3] })
  const L = d(`splanchnic-nerves/${k}lesser`, [T(1168), body(1150, .8), [x * 18 + 1, -78, 1124], [x * 17 + 3, -95, 1100], [x * 14 + 6, -112, 1080], at(g, .95)], { r: .6, free: [2, 10], out: ['aorta'] })
  d(`splanchnic-nerves/${k}lesser2`, [T(1146), from(L, body(1132, .8))], { r: .45, free: [2, 3] })
  d(`splanchnic-nerves/${k}least`, [T(1118), [x * 19, -72, 1100], [x * 19 + 1, -88, 1080], surface(s === '.l' ? 'FMA14753' : 'FMA14752', s === '.l' ? [24, -108, 1064] : [-12, -108, 1052])], { r: .45, free: [2, 1], out: ['aorta', 'cava', ...SPINE, appShape('abdomen', 'bones', 'vertebra-t12')] })
}

// Vagal trunks: the front one along the lesser curvature, with a branch to the liver; the back one with its branch to the
// celiac plexus. They go on from the ends in the chest.
const cur = A['left-gastric-artery'], e1 = [11, -119, 1160], e2 = [8, -101, 1165]
const front = over('stomach', [[13, -124, 1150], [30, -141, 1130], [34, -152, 1112], [22, -162, 1096], [6, -165, 1088]], 1.1), behind = over('stomach', [[12, -106, 1150], [28, -116, 1130], [31, -124, 1112], [20, -134, 1094], [6, -138, 1086]], 1.1)
const v1 = d('vagus-nerves/front', [e1, ...front], { r: .8, out: ['stomach'], tight: ['liver', 'pancreas'], free: [2, 1] })
d('vagus-nerves/hepatic', [from(v1, [12, -122, 1150]), [2, -128, 1140], [-10, -138, 1132], [-18, -146, 1122]], { r: .5, tight: ['liver', 'stomach'], free: [2, 4] })
const v2 = d('vagus-nerves/back', [e2, ...behind], { r: .9, out: ['stomach', 'aorta'], tight: ['pancreas'], free: [2, 1] })
d('vagus-nerves/celiac', [from(v2, [10, -105, 1154]), [4, -112, 1135], [0, -116, 1112], at(gr, .1)], { r: .7, out: ['aorta', 'cava', 'liver'], free: [2, 8] })

// Cisterna chyli: the wide lower end of the thoracic duct, in front of L1 and L2, on the right of the aorta. It takes the
// lumbar and the intestinal trunk.
const cis = d('thoracic-duct/cisterna', [[-3, -102, 1104], [-3.2, -104.5, 1094], [-3.5, -106, 1080], [-4, -108.5, 1064], [-4, -110.5, 1048]], { rounds: 0, lines: false })
cis.R = (j) => .7 + 1.9 * Math.sin(Math.PI * Math.min(1, Math.max(0, (j / (cis.pts.length - 1) - .25) / .75)))
for (const x of [-1, 1]) d(`thoracic-duct/trunk${x}`, [[-4, -110, 1050], [-3 + x * 6, -110, 1034], [x > 0 ? 15 : -20, -109, 1012]], { r: .7, out: [...GREAT, ...SPINE], free: [3, 1] })

// ---- Arteries of the wall
for (const s of SIDES) {
  const x = sg(s), o = { side: s }
  follow('lumbar-arteries', 'Lumbar arteries', { ...o, r: 1, each: true, root: (p, l) => surface('aorta', [x * 4 + 7, -112, p[2]]), out: [...GUT, 'cava'], tight: SPINE, free: [9, 1] })
  const il = follow('iliolumbar-arteries', 'Iliolumbar artery', { ...o, r: 1.3, root: (p) => surface(INT[s], p), out: [SAC], tight: [], free: [5, 1] })
  follow('iliolumbar-arteries', 'Iliacus branch of iliolumbar artery', { ...o, r: 1, join: il, out: ['colon', 'ileum'], sub: 'b' })
  const ie = follow('inferior-epigastric-arteries', 'Inferior epigastric artery', { ...o, r: 1.2, root: (p) => surface(EXT[s], [x * 50, -118, 868]), out: ['colon', 'ileum', 'jejunum', EXTV[s]], free: [4, 1] })
  // Deep circumflex iliac: behind the inguinal ligament to the anterior superior iliac spine, then along the inner lip of the crest.
  d(`deep-circumflex-iliac-arteries/${s.slice(1)}`, [surface(EXT[s], [x * 52, -119, 866]), [x * 60, -131, 868], [x * 78, -142, 882], [x * 98, -145, 900], [x * 113, -136, 917], [x * 121, -118, 935], [x * 122, -98, 948]], { r: 1.1, out: ['colon', 'ileum'], tight: [appShape('abdomen', 'bones', 'hip-bones')], free: [3, 1] })
}
follow('median-sacral-artery', 'Median sacral artery', { r: .9, low: 862, root: () => surface('aorta', [6, -112, 978]), out: [...SPINE, appShape('abdomen', 'bones', 'sacrum'), ...Object.values(COMV)], tight: [], free: [6, 1] })

// ---- Veins of the wall
const asc = {
  '.l': follow('ascending-lumbar-veins', 'Left ascending lumbar vein', { r: 1.2, out: [...SPINE, 'aorta'], tight: [PS], free: [2, 1], low: 938 }),
  '.r': follow('ascending-lumbar-veins', 'Right ascending lumbar vein', { r: 1.2, out: [...SPINE, 'cava'], tight: [PS], free: [2, 1], low: 938, pick: (i) => i === 0, side: '' }),
}
for (const s of SIDES) {
  const x = sg(s), z4 = [[1068, 1], [1034, 1], [1012, 1], [990, 1]]
  follow('lumbar-veins', 'Lumbar veins', { side: s, r: 1, join: asc[s], out: GUT, tight: SPINE, free: [3, 1] })
  // The third and fourth go on in front of the spine to the vena cava, the left ones behind the aorta.
  for (const [i, z] of [[1, 1034], [2, 1012], [3, 990]]) d(`lumbar-veins/${s.slice(1)}cava${i}`, [from(asc[s][0], [x * 21, -100, z]), ...(x > 0 ? [[14, -106, z + 1], [6, -108, z + 1], [-2, -110, z + 1]] : []), surface('cava', [-11, -112, z])], { r: .9, out: ['aorta', ...SPINE], free: [3, 4], tight: [] })
  const ev = follow('inferior-epigastric-veins', 'Inferior epigastric vein', { side: s, r: 1.2, tail: (p) => surface(EXTV[s], p), out: ['colon', 'ileum', 'jejunum', EXT[s]], free: [1, 5] })
  follow('iliolumbar-veins', 'Iliolumbar vein', { side: s, r: 1, tail: (p) => surface(COMV[s], [p[0], p[1], 925]), out: ['colon', 'ileum'], tight: [] })
}
