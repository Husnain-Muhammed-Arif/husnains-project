// What the drawn nerves, arteries and veins of the pelvis share. All in mm: x left, y back, z up. Each line is made for
// the left and for the right side. Places are written for the left.
import { readFileSync } from 'node:fs'
import { Vector3 } from 'three'
import { appShape, draw, from, nearest, over, shape } from '../abdomen/tools.mjs'

const read = (f) => JSON.parse(readFileSync(new URL(`../../assets-src/${f}`, import.meta.url)))
export const Z = read('pelvis-z.json'), O = read('pelvis-o3d.json')
export const SIDES = [['l', 1], ['r', -1]]
// A place on the left, for this side. The middle of the body lies at x -0.25.
export const to = (s) => ([x, y, z, ...r]) => [s > 0 ? x : -x - 0.5, y, z, ...r]
const bone = (id) => appShape('pelvis', 'bones', id), muscle = (id) => appShape('pelvis', 'muscles', id), band = (id) => appShape('pelvis', 'ligaments', id)
export const BONES = [bone('hip-bones'), bone('sacrum'), bone('coccyx')], HIP = bone('hip-bones'), SACRUM = bone('sacrum'), COCCYX = bone('coccyx')
export const MAX = muscle('gluteus-maximus'), MED = muscle('gluteus-medius'), MIN = muscle('gluteus-minimus'), PIRI = muscle('piriformis'), OBI = muscle('obturator-internus'), LEV = muscle('levator-ani'), COC = muscle('coccygeus')
export const SPH = muscle('external-anal-sphincter'), SHORT = ['superior-gemellus', 'inferior-gemellus', 'quadratus-femoris'].map(muscle), PSOAS = [muscle('psoas-major'), muscle('iliacus')]
export const SPINOUS = band('sacrospinous-ligaments'), TUBEROUS = band('sacrotuberous-ligaments')
export const RECTUM = 'FMA14544', BLADDER = 'FMA15900', COLON = 'colon'
export const FLOOR = [LEV, COC, OBI, PIRI]
export const EXT = { 1: 'FMA18807', '-1': 'FMA18806' }, EXTV = { 1: 'FMA18886', '-1': 'FMA18885' }, INT = { 1: 'FMA18810', '-1': 'FMA18809' }, INTV = { 1: 'FMA18888', '-1': 'FMA18887' }
// The way of a line: drawn(id, piece, points, options). L keeps every line by "id/piece".
export const L = {}
export const d = (id, piece, points, o = {}) => (L[`${id}/${piece}`] = draw(`${id}/${piece}`, points, { rounds: 45, ...o }))
export const tree = (t) => (typeof t === 'string' ? shape(t) : t)
// Just inside the wall of a vessel, so that a branch starts in it.
export const root = (t, p, deep = 1.2) => { const q = nearest(tree(t), new Vector3(...p)); return q.at.addScaledVector(q.out, -deep).toArray() }
export const lay = (t, points, lift, step = 6) => over(tree(t), points, lift, step)
export { from, nearest }

// The lines of a piece of Open3DModel or Z-Anatomy, for one side. pick: the numbers of the lines, the first is the main one.
// Another line starts where it meets one that is drawn already. low, back, front: it is cut off there.
export function follow(id, lines, side, pick, { low, front, join = [], thick, ...o } = {}) {
  const [k, s] = side, own = [...join]
  for (const n of pick) {
    let raw = lines[n].map((p) => to(s)([Math.abs(p[0]), p[1], p[2], p[3]]))
    // The pieces of the Open3DModel nerves that lie across the middle do not exist here, so Math.abs is safe.
    if (low !== undefined) raw = raw.filter((p) => p[2] >= low)
    if (front !== undefined) { const i = raw.findIndex((p) => p[1] < front); if (i > 0) raw = raw.slice(0, i) }
    if (raw.length < 3) continue
    const pts = raw.filter((_, i) => i % 6 === 0 || i === raw.length - 1).map((p) => p.slice(0, 3))
    if (own.length) for (const e of [0, pts.length - 1]) {
      const best = own.map((w) => from(w, pts[e])).reduce((a, b) => (dist(b, pts[e]) < dist(a, pts[e]) ? b : a))
      if (dist(best, pts[e]) < 7) pts[e] = best
    }
    const r = [Math.max(0.32, raw[0][3] * (thick ?? 1)), Math.max(0.24, raw.at(-1)[3] * (thick ?? 1))]
    own.push(d(id, `${k}${n}`, pts, { r, free: [3, 10], ...o }))
  }
  return own
}
export const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])
