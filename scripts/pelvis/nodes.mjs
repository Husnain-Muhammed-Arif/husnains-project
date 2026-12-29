// The lymph nodes of the pelvis, for place_lymph_nodes.mjs. Moore 6, "Lymph Nodes of Pelvis" with Fig. 6.20, and Moore 7,
// "Lymphatic Drainage of Gluteal and Thigh Regions": internal iliac nodes around the divisions of the internal iliac artery,
// sacral nodes in the hollow of the sacrum, gluteal nodes along the gluteal vessels, pararectal nodes beside the rectum, and
// superficial inguinal nodes below the inguinal ligament. Those last ones lie where Z-Anatomy has them.
import { readFileSync } from 'node:fs'
const L = JSON.parse(readFileSync(new URL('../drawn_pelvis.json', import.meta.url)))
const on = (id, key, t, step = [0, 0, 0]) => { const l = L[id][key], k = t * (l.length - 1), i = Math.min(l.length - 2, Math.floor(k)), p = [0, 1, 2].map((c) => (l[i][c] + (l[i + 1][c] - l[i][c]) * (k - i)) * 1000 + step[c]); return [p[0], p[2], -p[1]] }
const along = (id, key, list, step) => list.map((t, i) => on(id, key, t, typeof step === 'function' ? step(i) : step))
const spot = (...list) => list.map(([x, y, z]) => [x, z, -y])
export const GROUPS = {
  'internal-iliac-nodes': { long: 7, sides: true, heads: { all: spot([31, -98, 897], [17, -88, 889], [31, -80, 873], [27, -61, 866], [40, -80, 853], [45, -90, 834]) } },
  'sacral-nodes': { long: 6.5, through: ['rectum'], heads: { all: [...spot([-5, -98, 906], [6, -90, 899], [-4, -76, 892], [5, -60, 884]), ...along('lateral-sacral-arteries', 'l2', [0.35, 0.6, 0.85], [-2, -2, 0]), ...along('lateral-sacral-arteries', 'r2', [0.35, 0.6, 0.85], [2, -2, 0])] } },
  'pararectal-nodes': { long: 5.5, heads: { all: [...along('superior-rectal-artery', 'l1', [0.25, 0.45, 0.65], [3, 0, 0]), ...along('superior-rectal-artery', 'r1', [0.55, 0.75], [-3, 0, 0]), ...along('superior-rectal-artery', 'l2', [0.8], [0, 2, 0])] } },
  'gluteal-nodes': { long: 7, both: true, heads: { superior: along('superior-gluteal-arteries', 'l1', [0.72, 0.95], (i) => [0, 3, i ? 5 : 6]), inferior: along('inferior-gluteal-arteries', 'l1', [0.62, 0.85], (i) => [i ? 5 : -5, 4, 0]) } },
  'superficial-inguinal-nodes': {
    long: 9, both: true,
    heads: { superomedial: spot([16, -153, 805], [23, -155, 804], [30, -153, 800]), superolateral: spot([62, -152, 830], [52, -151, 821], [59, -152, 823]), inferior: spot([54, -146, 797], [57, -145, 782], [63, -142, 768], [57, -141, 754]) },
  },
}
