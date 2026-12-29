// The center lines of the nerves of the Open3DModel lower limb, fitted to our bones, in mm: x left, y back, z up. Its tubes
// are rings of points, one after the other, so the middle of each ring is a point of the line.
// Writes assets-src/pelvis-o3d.json: {name: [[[x, y, z, half the thickness], ...], ...]}, for the right side, as in the model.
import { readFileSync, writeFileSync } from 'node:fs'

const root = new URL('../../', import.meta.url)
const fit = JSON.parse(readFileSync(new URL('scripts/o3d_to_bones.json', root)))
const WANTED = /nerve|root|trunk|plexus|artery|vein/i
const v = [], parts = {}
let name
for (const l of readFileSync(new URL('assets-src/open3dmodel/lower-limb/lower-limb.obj', root), 'latin1').split('\n')) {
  // The fit is made for the mirrored model (-x). Back to the right side: turn it round again.
  if (l.startsWith('v ')) { const [x, y, z] = l.trim().split(/\s+/).slice(1).map(Number); v.push([-(-x * fit.scale + fit.shift[0]) * 1000, (-z * fit.scale + fit.shift[1]) * 1000, (y * fit.scale + fit.shift[2]) * 1000]) }
  else if (l.startsWith('o ')) { name = l.slice(2).trim(); if (WANTED.test(name)) parts[name] = [] }
  else if (l.startsWith('f ') && parts[name]) parts[name].push(l.trim().split(/\s+/).slice(1).map((p) => parseInt(p) - 1))
}
const out = {}
for (const [n, faces] of Object.entries(parts)) {
  const up = new Map(), find = (a) => { while (up.get(a) !== a) a = up.get(a); return a }
  for (const f of faces) for (const p of f) { if (!up.has(p)) up.set(p, p); const [a, b] = [find(p), find(f[0])]; if (a !== b) up.set(a, b) }
  const tubes = new Map(); for (const p of up.keys()) { const r = find(p); if (!tubes.has(r)) tubes.set(r, []); tubes.get(r).push(p) }
  const jump = new Map(); for (const f of faces) if (f.length === 4) { const s = [...f].sort((a, b) => a - b), k = s[2] - s[0]; if (k > 2) jump.set(k, (jump.get(k) ?? 0) + 1) }
  const k = [...jump].sort((a, b) => b[1] - a[1])[0]?.[0]
  const lines = []
  for (const pts of tubes.values()) {
    pts.sort((a, b) => a - b)
    if (!k || pts.length % k) { lines.push({ odd: pts.length, k }); continue }
    if (pts.length === k) continue // the lid of a tube
    const line = []
    for (let i = 0; i < pts.length; i += k) { const ring = pts.slice(i, i + k).map((p) => v[p]), c = [0, 1, 2].map((a) => ring.reduce((s, p) => s + p[a], 0) / k); line.push([...c, ring.reduce((s, p) => s + Math.hypot(...p.map((q, a) => q - c[a])), 0) / k].map((q) => +q.toFixed(2))) }
    lines.push(line)
  }
  out[n] = lines
}
writeFileSync(new URL('assets-src/pelvis-o3d.json', root), JSON.stringify(out))
for (const [n, ls] of Object.entries(out)) if (/lute|udend|acral|occyg|cutaneous_nerve_of|Obtur|quadr|Levator|Sciatic|S.*_root|Trunk|trunk/.test(n)) console.log(n, ls.map((l) => (l.odd ? 'ODD' : `\n    ${l.length} ${l[0].map((q) => q.toFixed(1))} > ${l.at(-1).map((q) => q.toFixed(1))}`)).join(''))
