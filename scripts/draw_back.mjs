// Draws the spinal cord with its coverings, the nerves and the vessels of the back that no free model has. See scripts/back/.
// Writes scripts/drawn/back-*.stl and scripts/drawn_back.json: for each part its lines, [x, y, z, half the thickness] in metres.
// "2:T5L" is a line of the second part ("heads") of that nerve or vessel. node scripts/draw_back.mjs
// The vertebral arteries and veins must be in public/models/back already: other lines start on them.
await import('./back/cord.mjs'); await import('./back/rami.mjs'); await import('./back/vessels.mjs')
const { lines, write } = await import('./back/out.mjs')
write()
for (const id in lines) console.log(id, Object.keys(lines[id]).length, 'lines', Object.values(lines[id]).reduce((s, l) => s + l.length, 0), 'points')
