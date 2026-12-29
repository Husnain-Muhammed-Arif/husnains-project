// Draws the vessels of the abdomen that no model has, or that run through our organs there. See scripts/abdomen/.
// Writes scripts/drawn_abdomen.json: for each part its lines, with [x, y, z, half the thickness] in metres.
// node scripts/draw_abdomen_vessels.mjs
import { writeFileSync } from 'node:fs'
import { all, check, FILES } from './abdomen/tools.mjs'
await import('./abdomen/arteries.mjs'); await import('./abdomen/veins.mjs'); await import('./abdomen/wall.mjs')
const out = {}
for (const l of all()) {
  const [id, piece = ''] = l.id.split('/'), n = l.pts.length - 1, step = Math.max(1, Math.round(n / Math.max(3, Math.round(l.length / 6))))
  const pts = l.pts.map((p, i) => [...p.toArray(), l.R(i)]).filter((_, i) => i % step === 0 || i === n)
  ;(out[id] ??= {})[piece] = pts.map((p) => p.map((v) => Math.round(v * 100) / 1e5))
}
writeFileSync(new URL('drawn_abdomen.json', import.meta.url), '{\n' + Object.entries(out).map(([id, ls]) => `  ${JSON.stringify(id)}: {\n${Object.entries(ls).map(([k, l]) => `    ${JSON.stringify(k)}: ${JSON.stringify(l)}`).join(',\n')}\n  }`).join(',\n') + '\n}\n')
console.log(Object.keys(out).length, 'parts,', all().length, 'lines')
check(Object.keys(FILES).filter((k) => !['splenicVein', 'mesocolicTaenia'].includes(k)))
if (process.argv.includes('wall')) {
  const { appShape } = await import('./abdomen/tools.mjs'), list = [...['l1', 'l2', 'l3', 'l4', 'l5'].map((k) => ['bones', `vertebra-${k}`]), ['bones', 'sacrum'], ['bones', 'hip-bones'], ['muscles', 'psoas-major'], ['muscles', 'iliacus'], ['muscles', 'quadratus-lumborum'], ['muscles', 'transversus-abdominis'], ['muscles', 'rectus-abdominis']]
  console.log('bones and muscles'); check(list.map(([l, id]) => [id, appShape('abdomen', l, id)]))
}
