// The portal vein, hepatic veins and hepatic arteries inside the liver, from BodyParts3D 4.0, laid into our liver, which is
// that of 3.0. The two livers lie a little apart and differ 5 mm in shape on average. So all vessels move by one shift, and
// the few spots that would then stick out of the liver are eased inside, together with what lies around them.
// Writes scripts/drawn/liver-*.stl (metres): node scripts/fit_liver_vessels.mjs
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { Vector3 } from 'three'
import { nearest, shape } from './abdomen/tools.mjs'

const SHIFT = [-3, 4, 16], ROOM = 2.5
const TREES = {
  'portal-right': ['FJ1913', 'FJ1914', 'FJ2405', 'FJ3073', 'FJ3074', 'FJ3111', 'FJ3112', 'FJ3113', 'FJ3122'],
  'portal-left': ['FJ1893', 'FJ2404', 'FJ3102', 'FJ3124', 'FJ3125', 'FJ3126', 'FJ3127', 'FJ3128'],
  'hepatic-right': ['FJ2416', 'FJ3118', 'FJ3119', 'FJ3120', 'FJ3121'], 'hepatic-middle': ['FJ2414', 'FJ1867', 'FJ3083', 'FJ3084', 'FJ3085', 'FJ3086'],
  'hepatic-left': ['FJ2415', 'FJ3097', 'FJ3098', 'FJ3099', 'FJ3100', 'FJ3101'],
  'artery-right': ['FJ1916', 'FJ1924', 'FJ2386', 'FJ2394', 'FJ3075', 'FJ3076', 'FJ3114', 'FJ3115', 'FJ3116', 'FJ3117'], 'artery-left': ['FJ1874', 'FJ3077', 'FJ3091', 'FJ3092', 'FJ3093', 'FJ3095', 'FJ3106', 'FJ3107'],
}
const PORTA = new Vector3(-23, -140, 1121), CAVA = new Vector3(-15, -115, 1182) // here they leave the liver
const liver = shape('liver'), seen = new Set()
const load = (n) => { const v = [], t = []; for (const l of readFileSync(['partof', 'isa'].map((k) => new URL(`../assets-src/bodyparts3d-${k}/unpacked/${k}_BP3D_4.0_obj_99/${n}.obj`, import.meta.url)).find(existsSync), 'latin1').split('\n')) { const a = l.trim().split(/\s+/); if (a[0] === 'v') v.push(a.slice(1, 4).map(Number)); else if (a[0] === 'f') for (let k = 2; k < a.length - 1; k++) t.push([a[1], a[k], a[k + 1]].map((x) => +x.split('/')[0] - 1)) } return { v, t } }
const key = (o) => JSON.stringify(o.v.slice(0, 5)) + o.v.length
for (const [name, files] of Object.entries(TREES)) {
  const pts = [], tris = []
  for (const f of files) { const o = load(f); if (seen.has(key(o))) continue; seen.add(key(o)); const s = pts.length; pts.push(...o.v.map((p) => new Vector3(p[0] + SHIFT[0], p[1] + SHIFT[1], p[2] + SHIFT[2]))); tris.push(...o.t.map((t) => t.map((i) => i + s))) }
  const need = (p) => { if (p.distanceTo(PORTA) < 17 || Math.hypot(p.x - CAVA.x, p.y - CAVA.y) < 16) return null; const q = nearest(liver, p), room = ROOM; return q.d > -room ? q.out.clone().multiplyScalar(-(q.d + room)) : null }
  let left = 0, most = 0, moved = 0
  const start = pts.map((p) => p.clone())
  for (let round = 0; round < 7; round++) {
    const bad = []; pts.forEach((p) => { const n = need(p); if (n && n.length() > .4) bad.push([p.clone(), n]) }); left = bad.length; if (!left) break
    const few = bad.filter((_, i) => i % Math.ceil(bad.length / 400) === 0)
    for (const p of pts) { let w = 0; const s = new Vector3(); let top = 0; for (const [q, n] of few) { const e = Math.exp(-p.distanceToSquared(q) / 72); w += e; top = Math.max(top, e); s.addScaledVector(n, e) } if (w > 1e-6) p.addScaledVector(s.divideScalar(w), top * .9) }
  }
  pts.forEach((p, i) => { const m = p.distanceTo(start[i]); moved += m; most = Math.max(most, m) })
  const out = Buffer.alloc(84 + tris.length * 50); out.writeUInt32LE(tris.length, 80)
  tris.forEach((t, i) => t.forEach((v, k) => pts[v].toArray().forEach((x, c) => out.writeFloatLE(x / 1000, 84 + i * 50 + 12 + k * 12 + c * 4))))
  writeFileSync(new URL(`drawn/liver-${name}.stl`, import.meta.url), out)
  const o = pts.filter((p) => p.distanceTo(PORTA) > 17 && Math.hypot(p.x - CAVA.x, p.y - CAVA.y) > 16 && nearest(liver, p).d > .3).length
  console.log(name.padEnd(15), tris.length, 'triangles, eased', (moved / pts.length).toFixed(2), 'mm on average,', most.toFixed(1), 'at most; still outside', o, 'of', pts.length)
}
