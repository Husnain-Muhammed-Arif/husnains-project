// The lymph nodes of the abdomen, for place_lymph_nodes.mjs. They lie along the vessels that the books name, so each spot is
// taken from our own vessels: how far along a line, and a step to one side (mm). Groups: Moore 5, "Lymphatic Vessels and Lymph
// Nodes of Posterior Abdominal Wall" and the lymphatic drainage of each organ, with Figs. 5.42, 5.46, 5.50, 5.56, 5.61, 5.70, 5.101.
import { readFileSync } from 'node:fs'
const L = JSON.parse(readFileSync(new URL('../drawn_abdomen.json', import.meta.url)))
const on = (id, key, t, step = [0, 0, 0]) => { const l = L[id][key], k = t * (l.length - 1), i = Math.min(l.length - 2, Math.floor(k)), p = [0, 1, 2].map((c) => (l[i][c] + (l[i + 1][c] - l[i][c]) * (k - i)) * 1000 + step[c]); return [p[0], p[2], -p[1]] }
const along = (id, key, list, step) => list.map((t, i) => on(id, key, t, typeof step === 'function' ? step(i, t) : step))
const spot = (...list) => list.map(([x, y, z]) => [x, z, -y])
const side = (a, b) => (i) => (i % 2 ? a : b)
const intestine = ['jejunal-arteries', 'ileal-arteries'].flatMap((id) => Object.keys(L[id]).filter((k) => /^\d+$/.test(k)).map((k) => [id, k]))

export const GROUPS = {
  // On both sides of the aorta and the vena cava, and between them.
  'lumbar-nodes': {
    heads: {
      left: spot([23, -113, 1052], [22, -118, 1040], [21, -120, 1027], [20, -121, 1013], [19, -122, 1000], [19, -121, 987], [22, -110, 1034], [21, -112, 1006]),
      intermediate: spot([-1, -124, 1046], [-2, -124, 1032], [-2, -125, 1016], [-2, -124, 1000], [-2, -121, 986]),
      right: spot([-27, -112, 1036], [-26, -114, 1022], [-26, -115, 1008], [-26, -114, 994], [-25, -112, 980], [-14, -139, 1006], [-12, -138, 992]),
    },
  },
  'celiac-nodes': { long: 7, heads: { all: spot([-3, -128, 1090], [0, -136, 1090], [8, -134, 1090], [14, -125, 1090], [12, -133, 1074], [-6, -132, 1084]) } },
  'superior-mesenteric-nodes': { long: 7, heads: { all: [...spot([13, -128, 1062], [13, -138, 1056], [12, -148, 1050]), ...along('superior-mesenteric-artery', '', [.06, .22, .32], [5, -1, 0])] } },
  'inferior-mesenteric-nodes': { long: 7, heads: { all: along('inferior-mesenteric-artery', '', [.1, .3, .5, .72], side([5, 0, 0], [-4, -4, 0])) } },
  // Along the two curvatures of the stomach.
  'gastric-nodes': {
    long: 7,
    heads: {
      left: along('left-gastric-artery', '', [.2, .33, .46, .58, .7, .82, .94], side([-4, 1, 1], [-3, -4, 0])),
      right: along('right-gastric-artery', '', [.35, .55, .78], [-1, 1, 4]),
    },
  },
  'gastro-omental-nodes': {
    long: 6.5,
    heads: {
      right: along('gastro-omental-arteries', 'right', [.18, .3, .42, .54, .66], [0, -1, -4]),
      left: along('gastro-omental-arteries', 'left', [.3, .62, .8], [0, 0, -4]),
    },
  },
  'pyloric-nodes': { long: 7, heads: { all: [...along('gastroduodenal-artery', '', [.2, .5, .8], side([-5, 1, 0], [5, 2, 1])), ...spot([-22, -160, 1062], [-13, -165, 1058], [-14, -152, 1106])] } },
  // Along the splenic artery, on the upper border of the pancreas, to the hilum of the spleen.
  'pancreaticosplenic-nodes': { long: 7, heads: { all: spot([18, -128, 1087], [30, -118, 1091], [42, -108, 1093], [54, -103, 1096], [66, -101, 1105], [72, -98, 1114], [70, -106, 1093]) } },
  'pancreaticoduodenal-nodes': { long: 6.5, heads: { all: [...along('pancreaticoduodenal-arteries', '1', [.3, .5, .75], [2, -4, 0]), ...along('pancreaticoduodenal-arteries', '2', [.3, .55, .8], [2, 4, 0])] } },
  // In the lesser omentum along the hepatic artery, up to the porta hepatis. The cystic node lies at the neck of the gallbladder.
  'hepatic-nodes': { long: 7, heads: { hepatic: [...along('hepatic-artery-proper', '1', [.25, .6, .9], side([5, 0, 1], [4, -4, 1])), ...spot([-26, -133, 1112])], cystic: spot([-41, -135, 1111]) } },
  // Three rows between the layers of the mesentery: at the gut, among the arcades, and the central ones (superior mesenteric nodes).
  'mesenteric-nodes': {
    long: 5.5,
    heads: {
      'juxta-intestinal': intestine.flatMap(([id, k]) => along(id, k, [.9], [0, 2, 3])),
      intermediate: intestine.flatMap(([id, k], i) => along(id, k, i % 2 ? [.4, .68] : [.52], [0, 2, 3])),
    },
  },
  'ileocolic-nodes': { long: 6.5, heads: { ileocolic: [...along('ileocolic-artery', '1', [.3, .55, .8, 1], side([0, 0, 5], [0, 1, -5])), ...along('ileocolic-artery', '4', [.5], [3, 2, -3])], appendicular: along('appendicular-artery', '', [.45, .8], [2, 2, 3]) } },
  // Along the arteries of the colon.
  'colic-nodes': {
    long: 6.5,
    heads: {
      right: [...along('right-colic-artery', '1', [.3, .6, .9], side([0, 1, 5], [0, 1, -5])), ...along('right-colic-artery', '2', [.5], [4, 0, 0])],
      middle: [...along('middle-colic-artery', '2', [.3, .7], [0, 1, 4]), ...along('middle-colic-artery', '3', [.3, .7], [0, 1, 4])],
      left: [...along('left-colic-artery', '1', [.6], [0, 1, 5]), ...along('left-colic-artery', '2', [.25, .6], [4, 1, 0]), ...along('left-colic-artery', '3', [.5], [0, 1, -4]), ...along('sigmoid-arteries', '1', [.5], [0, 1, 4]), ...along('sigmoid-arteries', '2', [.5], [0, 1, 4]), ...along('sigmoid-arteries', '3', [.5], [0, 1, 4])],
    },
  },
  'paracolic-nodes': { long: 5.5, heads: { all: along('marginal-artery', '', [.03, .09, .15, .21, .27, .33, .39, .45, .51, .57, .63, .69, .75, .81, .87, .93], (i, t) => (t < .2 ? [4, 1, 0] : t < .52 ? [0, 3, -4] : t < .85 ? [-4, 1, 0] : [-1, 1, 4])) } },
  'common-iliac-nodes': { long: 7.5, heads: { all: spot([26, -112, 962], [32, -114, 946], [36, -116, 928], [-32, -110, 958], [-37, -114, 942], [-40, -116, 926], [4, -116, 952], [-6, -115, 950]) } },
  'external-iliac-nodes': { long: 7.5, sides: true, heads: { all: spot([51, -118, 898], [55, -126, 880], [56, -132, 864], [34, -112, 888]) } },
}
