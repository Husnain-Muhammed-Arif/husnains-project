// Makes small files of the branches that grow_twigs.py has grown: only their middle lines and how thick they are.

// With only grown-nerves.json in the folder, only the nerves are packed. The veins need the arteries too.
// Then run twigs_outside.mjs with cut, and twigs_skin.mjs.
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { pack } from '../src/viewer/twigFile.js'

const region = process.argv[3] ?? 'left-hand'
const layers = {}
for (const grown of ['arteries', 'veins', 'nerves'].filter((l) => existsSync(join(process.argv[2], `grown-${l}.json`)))) {
  for (const row of JSON.parse(readFileSync(join(process.argv[2], `grown-${grown}.json`), 'utf8'))) (layers[row[0]] ??= []).push(row)
}
for (const [layer, rows] of Object.entries(layers)) {
  const groups = new Map()
  for (const [, partId, level, points, radii] of rows) {
    const key = `${partId} ${level}`
    if (!groups.has(key)) groups.set(key, { partId, level, lines: [] })
    // In Blender up is z, in the browser it is y.
    groups.get(key).lines.push({ points: points.map(([x, y, z]) => [x, z, -y]), radii })
  }
  // Thick ones first. A branch is never thicker than the one it comes from, so leaving out the last ones leaves no loose ends.
  for (const g of groups.values()) g.lines.sort((a, b) => Math.max(...b.radii) - Math.max(...a.radii))
  const file = pack([...groups.values()].sort((a, b) => (a.partId + a.level < b.partId + b.level ? -1 : 1)))
  writeFileSync(new URL(`../public/models/${region}/twigs-${layer}.bin`, import.meta.url), file)
  console.log(layer, rows.length, 'branches', Math.round(file.length / 1024), 'KB')
}
