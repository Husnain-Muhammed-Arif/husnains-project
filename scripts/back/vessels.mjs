// The vessels of the spinal cord and the venous plexuses of the spine. No free model has them. Drawn on our own cord, dura and bones
// after Moore, chapter 2 ("Vasculature of Vertebral Column", "Vasculature of Spinal Cord", Figures 2.29, 2.30, 2.52, 2.53) and Gray's
// for Students (Figures 2.53 to 2.56): one anterior and two posterior spinal arteries, helped by segmental medullary arteries, of which
// the great one (Adamkiewicz) is usually on the left and enters at a lower thoracic or upper lumbar level.
import { DoubleSide, Ray, Vector3 } from 'three'
import { appShape, draw, nearest, shape } from '../abdomen/tools.mjs'
import { COLUMN, foramina, NAMES, room } from './canal.mjs'
import { around, cord, exitOf, sac, SEGMENTS, X0 } from './cord.mjs'
import { put } from './out.mjs'
import { near, nearestOf, RAMI } from './rami.mjs'

const V = (x, y, z) => new Vector3(x, y, z), P = (v) => v.toArray(), clamp = (v, a, b) => Math.min(b, Math.max(a, v))
const down = (top, low, step) => { const n = Math.max(2, Math.round((top - low) / step)); return Array.from({ length: n + 1 }, (_, i) => top + ((low - top) * i) / n) }
const END = SEGMENTS.at(-1).low, SIDES = [[1, 'L'], [-1, 'R']]
const along = (angle, off, top, low, r, step = 8) => [down(top, low, step).map((z) => around(cord(z), angle, off)), r]

// Along the cord. The groove in front is 1.5 mm deep, so the artery there lies half in it.
put('anterior-spinal-artery', 'cord', ...along(180, 0.1, 1491, END + 1, 0.55))
SIDES.forEach(([side, s]) => put('posterior-spinal-arteries', s, ...along(side * 30, 0.35, 1491, END + 3, 0.4)))
put('spinal-veins', 'A', ...along(188, 0.55, 1488, END + 4, 0.4)); put('spinal-veins', 'P', ...along(3, 0.3, 1488, END + 4, 0.5))
SIDES.forEach(([side, s]) => { put('spinal-veins', `A${s}`, ...along(side * 152, 0.4, 1488, END + 8, 0.32)); put('spinal-veins', `P${s}`, ...along(side * 50, 0.45, 1488, END + 8, 0.32)) })
down(1480, END + 12, 26).forEach((z, i) => SIDES.forEach(([side, s]) => { for (const [n, a, b] of [['A', 188, side > 0 ? 152 : 208], ['P', 3, side * 50]]) put('spinal-veins', `${n}${s}${i}`, [0, 0.33, 0.67, 1].map((t) => around(cord(z - 5 * t), a + (b - a) * t, 0.5)), 0.28) }))
// The start of the anterior and posterior spinal arteries: from the vertebral arteries, just above the foramen magnum.
const VERTEBRAL = appShape('back', 'arteries', 'vertebral-arteries')
SIDES.forEach(([side, s]) => {
  const q = nearest(VERTEBRAL, V(side * 12, -88, 1508)).at, w = nearest(VERTEBRAL, V(side * 16, -76, 1498)).at, z = 1491
  put('anterior-spinal-artery', s, [q, q.clone().lerp(around(cord(z), 180, 1.2), 0.5).add(V(0, -0.5, 1)), around(cord(z), 180, 0.1)], 0.45)
  put('posterior-spinal-arteries', `${s}0`, [w, w.clone().lerp(around(cord(z), side * 60, 1), 0.6), around(cord(z), side * 30, 0.35)], 0.4)
})

// The branch that every segmental artery sends into its foramen, with an artery to each root. Some go on to the spinal arteries.
const LEVELS = ['C3', 'C4', 'C5', 'C6', 'C7', 'C8', ...Array.from({ length: 12 }, (_, i) => `T${i + 1}`), 'L1', 'L2', 'L3', 'L4', 'L5']
const SEGMENTAL = [['chest', 'arteries', 'supreme-intercostal-arteries'], ['chest', 'arteries', 'posterior-intercostal-arteries'], ['chest', 'arteries', 'subcostal-arteries'], ['abdomen', 'arteries', 'lumbar-arteries'], ['abdomen', 'arteries', 'iliolumbar-arteries']].map((a) => appShape(...a))
const SEGVEINS = [['chest', 'veins', 'posterior-intercostal-veins'], ['chest', 'veins', 'subcostal-veins'], ['abdomen', 'veins', 'lumbar-veins'], ['abdomen', 'veins', 'iliolumbar-veins']].map((a) => appShape(...a))
const VEIN = appShape('back', 'veins', 'vertebral-veins')
const closest = (trees, p) => trees.map((t) => nearest(t, p)).reduce((m, q) => (q.at.distanceTo(p) < m.at.distanceTo(p) ? q : m)).at
const FRONT = { C5L: 1, C7R: 1, T3L: 1, T10L: 2, L2R: 1 }, BACK = { C4R: 1, C6L: 1, T5R: 1, T8L: 1, T11R: 1, L1L: 1 }
const segment = (n) => SEGMENTS.find((s) => s.name === n)
LEVELS.forEach((name) => SIDES.forEach(([side, s]) => {
  const F = exitOf(name, side), mark = `${name}${s}`, neck = name[0] === 'C', outside = V(F.x + side * 5, F.y - 2.6, F.z + 2.2)
  const source = neck ? nearest(VERTEBRAL, F).at : closest(SEGMENTAL, F), walls = near(F.z, 20)
  // As close to the nerve as there is room, and never in bone.
  const line = draw(`spinal-branches/${mark}`, [source, outside, V(F.x, F.y - 2.4, F.z + 2.4)].map(P), { r: 0.5, out: walls, free: [2, 0], lines: false, rounds: 40 })
  put('spinal-branches', mark, line.pts.filter((_, i, l) => i % 3 === 0 || i === l.length - 1), 0.5)
  const at = line.pts.at(-1), S = segment(name), mid = clamp((S.top + S.low) / 2, S.low, S.top), zd = Math.min(F.z + (name[0] === 'L' ? 15 : name[0] === 'T' ? 7 : 3), 1485)
  for (const back of [true, false]) {
    const door = around(sac(zd), side * (back ? 84 : 100), -0.9), far = back ? BACK[mark] : FRONT[mark], id = !far ? 'radicular-arteries' : 'segmental-medullary-arteries'
    const points = [at, at.clone().lerp(door, 0.5).add(V(0, back ? 0.8 : -0.8, 0)), door]
    if (far) { // up along its root to the cord, and into the long artery with a hairpin bend
      const top = Math.max(mid, END + 14)
      down(zd, top, 9).slice(1, -1).forEach((z) => points.push(around(sac(z), side * (back ? 70 : 118), -1.1)))
      const own = back ? 30 : 180, first = back ? 62 : 130
      for (const [t, up] of [[0, 0], [0.45, 5], [0.85, 7]]) points.push(around(cord(top + up), side * (first + (own - first) * t), 0.75))
      points.push(around(cord(top + 4), side * own, 0.5), around(cord(top - 3), side * own, 0.3))
      put(id, `${far === 2 ? 2 : 1}:${mark}${back ? 'P' : 'A'}`, points, far === 2 ? 0.7 : 0.42)
    } else {
      const z = Math.min(mid, zd + 12), end = around(sac(z), side * (back ? 72 : 112), -1.2)
      points.push(end)
      put('radicular-arteries', `${mark}${back ? 'P' : 'A'}`, points, [0.4, 0.38, 0.34, 0.24])
    }
  }
}))

// The dorsal branches of the segmental arteries, beside the posterior rami.
const stems = {}
for (const [key, ramus] of Object.entries(RAMI).sort(([a], [b]) => a.endsWith('M') - b.endsWith('M'))) {
  const [, level, s, medial] = key.match(/^([CTL]\d+)([LR])(M?)$/), side = s === 'L' ? 1 : -1
  if (level[0] === 'C') continue
  const F = exitOf(level, side), way = ramus.pts.filter((_, i, l) => i % 2 === 0 || i === l.length - 1).map((p, i, l) => p.clone().add(V(side * 0.5, 0.6, 1.4 - (0.5 * i) / l.length)))
  const start = closest(SEGMENTAL, V(F.x + side * 5, F.y, F.z + 3)), stem = medial ? [nearestOf(stems[level + s], way[0])] : [start, V(F.x + side * 8, F.y + 4, F.z + 2)]
  const line = draw(`dorsal-branches/${key}`, [...stem, ...way].map(P), { r: [0.65, 0.3], out: [...near((way[0].z + way.at(-1).z) / 2, 60), ...(level[0] === 'L' || +level.slice(1) > 10 ? [appShape('back', 'muscles', 'quadratus-lumborum')] : [])], free: [2, 0.5], rounds: 40 })
  if (!medial) stems[key] = line.pts
  put('dorsal-branches-segmental', key, line.pts.filter((_, i, l) => i % 3 === 0 || i === l.length - 1), line.pts.filter((_, i, l) => i % 3 === 0 || i === l.length - 1).map((_, i, l) => 0.65 - (0.35 * i) / l.length))
}

// The internal vertebral venous plexus, on the dura: two long channels in front, wavy, two thinner ones behind, joined at every vertebra.
const onDura = (z, angle, r) => { const s = sac(z); return around(s, angle, r + 0.2) }
const thick = (p, most) => clamp(room(p) - 0.15, 0.45, most)
const vertebraMid = Object.fromEntries(COLUMN.slice(1, 24).map((n, i) => { const f = foramina[i], above = i ? foramina[i - 1].z : 1474; return [NAMES[i + 1], (above + f.z) / 2] }))
const wave = (z) => { let least = 99; for (const m of Object.values(vertebraMid)) least = Math.min(least, Math.abs(z - m)); return Math.exp(-((least / 7) ** 2)) } // 1 at the middle of a body
for (const [side, s] of SIDES) {
  const front = down(1489, 888, 5).map((z) => onDura(z, side * (128 + 24 * wave(z)), 0.9)), behind = down(1489, 888, 7).map((z) => onDura(z, side * (38 + 14 * wave(z)), 0.6))
  put('internal-vertebral-venous-plexus', `1:${s}`, front, front.map((p) => thick(p, 1)))
  put('internal-vertebral-venous-plexus', `2:${s}`, behind, behind.map((p) => thick(p, 0.7)))
}
for (const [name, z] of Object.entries(vertebraMid)) {
  const arc = (from, to, r, n = 6) => Array.from({ length: n + 1 }, (_, i) => onDura(z, from + ((to - from) * i) / n, r))
  put('internal-vertebral-venous-plexus', `1:${name}`, arc(152, 208, 0.7), 0.7)
  put('internal-vertebral-venous-plexus', `2:${name}`, arc(-52, 52, 0.5), 0.5)
  for (const [side, s] of SIDES) put('internal-vertebral-venous-plexus', `2:${name}${s}`, arc(side * 52, side * 152, 0.45), 0.42)
  // The basivertebral veins, inside the body, to the plexus behind it.
  const body = shape(COLUMN[NAMES.indexOf(name)]), back = onDura(z, 180, 0.7), face = body.raycastFirst(new Ray(V(X0, -260, z), V(0, 1, 0)), DoubleSide)?.point
  if (!face) continue
  const deep = back.y - face.y, wide = clamp(deep * 0.45, 5, 14)
  for (const [side, s] of SIDES) put('basivertebral-veins', `${name}${s}`, [back, V(X0 + side * 1, back.y - deep * 0.32, z), V(X0 + side * wide * 0.6, back.y - deep * 0.52, z + 0.8), V(X0 + side * wide, back.y - deep * 0.62, z + 0.5)], [0.85, 0.75, 0.55, 0.35])
  put('basivertebral-veins', `${name}M`, [V(X0, back.y - deep * 0.3, z), V(X0 + 0.5, back.y - deep * 0.6, z - 0.6), V(X0, back.y - deep * 0.8, z)], [0.7, 0.5, 0.3])
  // The external plexus: in front on the bodies, behind on the arches.
  const seen = (x, h, way) => { const list = near(h, 3).filter((t) => t !== shape('FMA16202') || way > 0).map((t) => t.raycastFirst(new Ray(V(x, way * 400, h), V(0, -way, 0)), DoubleSide)?.point).filter(Boolean); return list.length ? list.reduce((m, p) => (p.y * way > m.y * way ? p : m)).clone().add(V(0, way * 0.75, 0)) : null }
  const row = (xs, h, way) => xs.map((x) => seen(x + X0, h, way)).filter((p, i, l) => p && Math.abs(p.y - (l.find(Boolean)?.y ?? p.y)) < 22)
  const wideFront = name[0] === 'C' ? 9 : name[0] === 'T' ? 12 : 18, xsF = [-1, -0.7, -0.35, 0, 0.35, 0.7, 1].map((k) => k * wideFront), i = NAMES.indexOf(name), f = foramina[i - 1]
  const ring = row(xsF, z, -1); if (ring.length > 2) put('external-vertebral-venous-plexus', `1:${name}`, ring, 0.55)
  for (const x of [-0.62, 0.1, 0.62]) { const q = [z + 3, z, z - (z - f.z) * 0.55, f.z - 1, f.z - 7].map((h, k) => seen(x * wideFront + (k % 2) * 1.6, h, -1)).filter(Boolean); if (q.length > 2) put('external-vertebral-venous-plexus', `1:${name}${x}`, q, 0.45) }
}
// Behind: over the laminae and beside the spinous processes.
for (const [name, z] of Object.entries(vertebraMid)) for (const [side, s] of SIDES) {
  const t = shape(COLUMN[NAMES.indexOf(name)]), x1 = name[0] === 'L' ? 11 : 9, f = foramina[NAMES.indexOf(name) - 1], h = f.z - (name[0] === 'T' ? 4 : 2)
  const look = (x, k) => t.raycastFirst(new Ray(V(side * x + X0, 400, k), V(0, -1, 0)), DoubleSide)?.point
  const heights = [10, 7, 4, 1, -2, -5, -8].map((d) => h + d), good = heights.map((k) => look(x1, k)).filter(Boolean)
  if (good.length < 3) continue
  put('external-vertebral-venous-plexus', `2:${name}${s}`, good.map((p) => p.clone().add(V(0, 0.8, 0))), 0.55)
  const mid = good[Math.floor(good.length / 2)], toSpine = [mid, ...[0.75, 0.5, 0.3].map((k) => look(x1 * k, mid.z - 2)).filter(Boolean)].map((p) => p.clone().add(V(side * 0.4, 0.8, 0)))
  if (toSpine.length > 2) put('external-vertebral-venous-plexus', `2:${name}${s}S`, toSpine, 0.45)
  const next = shape(COLUMN[NAMES.indexOf(name) + 1]), n2 = next.raycastFirst(new Ray(V(side * x1 + X0, 400, good.at(-1).z - 11), V(0, -1, 0)), DoubleSide)?.point
  if (n2) put('external-vertebral-venous-plexus', `2:${name}${s}N`, [good.at(-1).clone().add(V(0, 0.8, 0)), good.at(-1).clone().lerp(n2, 0.5).add(V(side * 1.2, 1.8, 0)), n2.clone().add(V(0, 0.8, 0))], 0.45)
}

// The intervertebral veins: from the plexus through the foramina, beside the nerves, to the segmental veins.
LEVELS.forEach((name) => SIDES.forEach(([side, s]) => {
  const F = exitOf(name, side), z = Math.min(F.z - 1.5, 1485), a = onDura(z, side * 128, 0.6), target = name[0] === 'C' ? nearest(VEIN, V(F.x + side * 5, F.y - 2, F.z)).at : closest(SEGVEINS, V(F.x + side * 6, F.y - 2, F.z))
  const far = target.distanceTo(F) > 45 ? V(F.x + side * 6, F.y - 3, F.z - 2) : target
  const line = draw(`intervertebral-veins/${name}${s}`, [a, V(F.x, F.y - 2.2, F.z - 2.6), V(F.x + side * 5, F.y - 3, F.z - 2), far].map(P), { r: 0.6, out: near(F.z, 20), free: [3, 2], lines: false, rounds: 40 })
  put('intervertebral-veins', `${name}${s}`, line.pts.filter((_, i, l) => i % 2 === 0 || i === l.length - 1), 0.6)
}))
