// The veins of the abdomen that are drawn, most of them beside their artery. Real shapes of BodyParts3D 3.0 are the inferior
// vena cava, the splenic, renal and iliac veins and the top of the superior mesenteric vein. Courses: Moore 5, "Hepatic
// Portal Vein and Portal-Systemic Anastomoses" and Fig. 5.75 (the stomach, bowel and spleen drain into the portal vein, which
// is formed behind the neck of the pancreas), "Suprarenal glands" (right vein into the vena cava, left into the renal vein).
import { appShape, at, beside, draw, from, known, on, over, shape } from './tools.mjs'
import { A, GREATER, TRUNK, toMarginal } from './arteries.mjs'
import { Vector3 } from 'three'

export const N = {}
const PSOAS = appShape('abdomen', 'muscles', 'psoas-major')
const near = at, bowel = ['jejunum', 'ileum'], d = (id, points, o) => (N[id] = draw(id, points, o))
// The left renal vein (real shape) and the common trunk of both renal veins with the cava
TRUNK.renalVeinLeft = known('renalVeinLeft', [[-6, -126, 1055], [4, -125, 1055], [19, -116, 1053], [29, -105, 1054], [37, -93, 1056], [43, -86, 1058]], 3)
TRUNK.renalVeinRight = known('renalVeinRight', [[-16, -120, 1051], [-26, -119, 1049], [-32, -113, 1049], [-42, -98, 1048], [-52, -90, 1049]], 3)

// ---- Portal vein: formed behind the neck of the pancreas, in front of the vena cava, behind the first part of the duodenum,
// and in the free edge of the lesser omentum behind the bile duct and the hepatic artery.
const portal = d('portal-vein/trunk', [[-4, -128, 1072], [-8, -128, 1081], [-14, -128, 1093], [-19, -131, 1106], [-21, -137, 1120]], { r: [4.6, 4.4], out: ['duodenum', 'stomach'], tight: ['pancreas', 'cava'], free: [6, 6] })
const smv = d('superior-mesenteric-vein', [[0, -148, 1045], ...beside(A['superior-mesenteric-artery'], [-1, .1, 0], 6, [.12, .9])], { r: [3.6, 1.8], out: ['duodenum', 'cava'], tight: bowel, free: [3, 0] })
const imv = d('inferior-mesenteric-vein', [from(TRUNK.splenicVein, [20, -123, 1078]), [25, -119, 1066], [28, -119, 1050], [28, -120, 1030], [26, -126, 1012], [22, -132, 995], [21, -132, 975], [18, -126, 952], [11, -118, 936]], { r: [2, 1.5], out: ['leftUreter', 'aorta'], tight: ['pancreas', 'jejunum', 'ileum', 'duodenum'], free: [3, 1] })

// ---- Stomach
const lesser = A['left-gastric-artery'], n1 = beside(lesser, [-.3, .9, .2], 2.4, [.5, 1])
d('gastric-veins/left', [near(portal, .3), [-4, -128, 1100], [3, -122, 1118], [6, -115, 1138], ...n1], { r: [1.6, .8], out: ['stomach', 'aorta', 'cava'], tight: ['liver', 'pancreas'], free: [5, 1] })
d('gastric-veins/right', [near(portal, .45), [-13, -140, 1101], ...beside(A['right-gastric-artery'], [0, .9, .3], 1.9, [.3, 1])], { r: [1, .7], out: ['stomach', 'duodenum'], tight: ['liver'], free: [5, 1] })
const go = d('gastro-omental-veins/right', [near(smv, 0), [-6, -152, 1052], [-12, -157, 1058], ...beside(A['gastro-omental-arteries/right'], [0, -.2, -1], 2.4, [.12, 1])], { r: [1.5, .9], out: ['stomach', 'colon'], tight: ['pancreas', 'jejunum', 'duodenum'], free: [4, 1] })
d('gastro-omental-veins/left', [from(TRUNK.splenicVein, [72, -101, 1099]), ...beside(A['gastro-omental-arteries/left'], [-.2, 0, -1], 2.5, [.2, 1])], { r: [1.4, .9], out: ['colon'], tight: ['spleen', 'stomach'], free: [4, 1] })
for (let i = 1; i < 5; i++) d(`short-gastric-veins/${i}`, [from(TRUNK.splenicVein, [80, -95, 1099]), ...beside(A[`short-gastric-arteries/${i}`], [.6, .5, 0], 1.7, [.3, 1])], { r: [.9, .6], tight: ['stomach', 'spleen'], free: [4, 1] })
;[1, 2, 3].forEach((i) => d(`splenic-vein/${i}`, [[79, -95, 1099], ...beside(A[`splenic-artery/${i}`], [.2, -1, -.2], 3, [.4, 1])], { r: [1.8, 1.2], free: [3, 20] }))

// The left gastric vein also takes the veins of the lower esophagus, which join those of the azygos system above.
for (const [i, x, y] of [[1, 6, -118], [2, 17, -110], [3, 9, -101]]) d(`gastric-veins/esophageal${i}`, [from(N['gastric-veins/left'], [7, -113, 1146]), [x, y, 1158], [x - 1, y + 3, 1172], [x - 2, y + 9, 1190], [x - 2, y + 14, 1204]], { r: [.8, .6], out: ['liver', appShape('abdomen', 'organs', 'esophagus')], tight: ['stomach'], free: [3, 1], lines: false })

// ---- Duodenum and pancreas
for (const [i, to, k] of [[1, 'go', .05], [2, 'portal', .15], [4, 'smv', .06], [5, 'smv', .04]]) d(`pancreaticoduodenal-veins/${i}`, [to === 'go' ? near(go, .12) : to === 'portal' ? near(portal, k) : near(smv, k), ...beside(A[`pancreaticoduodenal-arteries/${i}`], i === 1 || i === 4 ? [.5, -.4, .6] : [.5, .4, .6], 2, [.25, 1])], { r: [1, .7], out: ['duodenum'], tight: ['pancreas', 'cava'], free: [5, 1] })

// ---- Small bowel and right half of the colon, into the superior mesenteric vein
for (const l of Object.values(A)) { const m = l.id.match(/^(jejunal|ileal)-arteries\/(\d+)$/); if (!m) continue; const pts = beside(l, [0, .55, -.8], 2.3, [.12, 1]); d(`${m[1]}-veins/${m[2]}`, [from(smv, near(l, .0)), ...pts], { r: [1.4, .8], out: ['aorta', 'cava', 'duodenum', 'leftUreter', 'rightUreter'], tight: [...bowel, 'colon'], free: [6, 1] }) }
const POST = ['cava', 'aorta', 'rightUreter', 'leftUreter']
const branch = (id, root, art, side, mm, o = {}, part = [.12, 1]) => d(id, [root, ...beside(A[art], side, mm, part)], { r: [1.1, .8], out: ['colon'], tight: bowel, free: [4, 2], ...o })
const mc = branch('middle-colic-vein/1', near(smv, .02), 'middle-colic-artery/1', [-1, 0, .2], 2.8, { r: 1.5, tight: ['pancreas', 'colon', ...bowel], out: [] }, [.3, 1])
branch('middle-colic-vein/2', near(mc, 1), 'middle-colic-artery/2', [0, .5, .8], 2.2, { tight: ['pancreas', 'jejunum'] }); branch('middle-colic-vein/3', near(mc, 1), 'middle-colic-artery/3', [0, .5, .8], 2.2, { tight: ['pancreas', 'jejunum', 'duodenum'] })
const rc = branch('right-colic-vein/1', from(smv, [-8, -146, 996]), 'right-colic-artery/1', [0, .3, -1], 2.8, { r: [1.5, 1.2], out: [...POST, 'duodenum'], free: [4, 0] }, [.2, 1])
branch('right-colic-vein/2', near(rc, 1), 'right-colic-artery/2', [1, 0, .2], 2); branch('right-colic-vein/3', near(rc, 1), 'right-colic-artery/3', [1, 0, -.2], 2)
const ic = branch('ileocolic-vein/1', from(smv, [-14, -138, 976]), 'ileocolic-artery/1', [-.3, .3, -1], 2.9, { r: [1.7, 1.3], out: [...POST, 'colon'], free: [4, 0] }, [.2, 1])
branch('ileocolic-vein/2', near(ic, .8), 'ileocolic-artery/2', [1, 0, .2], 2); branch('ileocolic-vein/3', near(ic, 1), 'ileocolic-artery/3', [.4, 0, -1], 2); branch('ileocolic-vein/4', near(ic, 1), 'ileocolic-artery/4', [.2, .2, -1], 2); branch('ileocolic-vein/5', near(ic, 1), 'ileocolic-artery/5', [0, .3, -1], 2.2, { free: [4, 4] })
branch('appendicular-vein', near(ic, 1), 'appendicular-artery', [1, .3, .4], 1.7, { r: [.9, .6], out: ['appendix', 'colon'] })

// ---- Left half of the colon, into the inferior mesenteric vein
const lc = branch('left-colic-vein/1', from(imv, [25, -126, 1010]), 'left-colic-artery/1', [0, .2, 1], 2.6, { r: [1.4, 1.2], out: ['leftUreter'], tight: ['jejunum', 'duodenum'], free: [4, 0] }, [.8, 1])
branch('left-colic-vein/2', near(lc, 1), 'left-colic-artery/2', [1, .2, -.3], 2.2, { out: ['colon', 'leftKidney', 'duodenum'] }); branch('left-colic-vein/3', near(lc, 1), 'left-colic-artery/3', [.3, .2, -1], 2.2, { out: ['colon', 'leftKidney', 'leftUreter', PSOAS] })
;[[1, [21, -132, 974]], [2, [18, -126, 952]], [3, [11, -118, 936]]].forEach(([i, p]) => branch(`sigmoid-veins/${i}`, from(imv, p), `sigmoid-arteries/${i}`, [.3, 0, 1], 2.3, { out: ['colon', 'leftUreter', PSOAS] }, [.25, 1]))
d('superior-rectal-vein', [near(imv, 1), ...beside(A['superior-rectal-artery'], [1, -.2, 0], 2.9, [.1, 1])], { r: [1.5, 1.2], out: ['FMA14544', 'colon'], tight: bowel, free: [1, 1] })
export const marginal = d('marginal-vein', beside(A['marginal-artery'], [0, 1, 0], 2.1), { r: .9, out: ['colon', 'leftKidney', 'rightKidney', 'gallbladder'], tight: ['duodenum', 'pancreas', PSOAS, ...bowel], free: [1, 1] })

// ---- Around the navel: small veins beside the round ligament of the liver, from the left portal branch to the navel.
const wall = 'z:rectus'
for (const s of [-1, 1]) d(`paraumbilical-veins/${s < 0 ? 'right' : 'left'}`, [[-4 + s * .8, -176, 1118], [-4 + s * 1.2, -184, 1095], [-3 + s * 1.5, -186, 1070], [-2 + s * 1.6, -185, 1040], [-1 + s * 1.6, -183, 1005], [s * 1.5, -181, 978]], { r: [.8, .7], out: ['colon'], tight: ['liver', 'stomach', ...bowel], free: [8, 1], lines: false })

// ---- Suprarenal veins: the right one is short and enters the vena cava, the left one the left renal vein.
d('suprarenal-veins/right', [[-20, -110, 1096], [-27, -88, 1096], on('rightAdrenal', [-34, -74, 1094], .5)], { r: 1.2, free: [8, 1], lines: false })
d('suprarenal-veins/left', [from(TRUNK.renalVeinLeft, [27, -107, 1054]), [28, -98, 1070], on('leftAdrenal', [31, -86, 1088], .5)], { r: 1.2, free: [4, 1] })
