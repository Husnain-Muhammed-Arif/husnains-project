// Puts the nerves of Open3DModel along our own bones and muscles, and draws the vessels and nerves of the pelvis that no
// model has. See scripts/pelvis/. Writes scripts/drawn_pelvis.json: for each part its lines, [x, y, z, half the thickness] in
// metres. "2:l1" is a line of the second part ("heads") of that nerve or vessel.
// First: lines_of_z.py and lines_of_o3d.mjs in scripts/pelvis/, and the sacral plexus must be in public/models/pelvis already.
// node scripts/draw_pelvis.mjs
import { writeFileSync } from 'node:fs'
import { all, check, appShape } from './abdomen/tools.mjs'
await import('./pelvis/nerves.mjs'); await import('./pelvis/arteries.mjs'); await import('./pelvis/veins.mjs')
const out = {}
for (const l of all()) {
  const [id, piece] = l.id.split('/'), n = l.pts.length - 1, step = Math.max(1, Math.round(n / Math.max(3, Math.round(l.length / 5))))
  const pts = l.pts.map((p, i) => [...p.toArray(), l.R(i)]).filter((_, i) => i % step === 0 || i === n)
  ;(out[id] ??= {})[piece] = pts.map((p) => p.map((v) => Math.round(v * 100) / 1e5))
}
writeFileSync(new URL('drawn_pelvis.json', import.meta.url), '{\n' + Object.entries(out).map(([id, ls]) => `  ${JSON.stringify(id)}: {\n${Object.entries(ls).map(([k, l]) => `    ${JSON.stringify(k)}: ${JSON.stringify(l)}`).join(',\n')}\n  }`).join(',\n') + '\n}\n')
console.log(Object.keys(out).length, 'parts,', all().length, 'lines')
const P = (l, id) => [id, appShape('pelvis', l, id)]
console.log('organs and bones'); check(['FMA14544', 'FMA15900', 'colon', P('bones', 'hip-bones'), P('bones', 'sacrum'), P('bones', 'coccyx'), P('bones', 'femurs')])
if (process.argv.includes('muscles')) { console.log('muscles'); check(['gluteus-maximus', 'gluteus-medius', 'gluteus-minimus', 'piriformis', 'obturator-internus', 'levator-ani', 'coccygeus', 'quadratus-femoris', 'superior-gemellus', 'inferior-gemellus', 'external-anal-sphincter', 'psoas-major', 'iliacus'].map((id) => P('muscles', id))) }
