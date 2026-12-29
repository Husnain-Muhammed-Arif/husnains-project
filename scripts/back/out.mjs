// Where the drawn parts of the back go: shapes to scripts/drawn/back-<name>.stl (metres), lines to a list for drawn_back.json.
import { writeFileSync } from 'node:fs'
export function save(name, tris) {
  const out = Buffer.alloc(84 + tris.length * 50)
  out.writeUInt32LE(tris.length, 80)
  tris.forEach((t, i) => t.forEach((p, k) => p.toArray().forEach((v, c) => out.writeFloatLE(v / 1000, 84 + i * 50 + 12 + k * 12 + c * 4))))
  writeFileSync(new URL(`../drawn/back-${name}.stl`, import.meta.url), out)
  console.log(name, tris.length, 'triangles')
}
export const lines = {}
// points: Vector3 in mm. r: half the thickness, one number or one for each point.
export function put(id, piece, points, r) {
  const list = points.map((p, i) => [...p.toArray(), Array.isArray(r) ? r[i] : r]).filter((p, i, l) => !i || Math.hypot(...[0, 1, 2].map((k) => p[k] - l[i - 1][k])) > 0.4)
  if (list.flat().some((v) => !Number.isFinite(v))) throw new Error(`${id} ${piece}`)
  ;(lines[id] ??= {})[piece] = list.map((p) => p.map((v) => Math.round(v * 100) / 1e5))
}
export const write = () => writeFileSync(new URL('../drawn_back.json', import.meta.url), '{\n' + Object.entries(lines).map(([id, ls]) => `  ${JSON.stringify(id)}: {\n${Object.entries(ls).map(([k, l]) => `    ${JSON.stringify(k)}: ${JSON.stringify(l)}`).join(',\n')}\n  }`).join(',\n') + '\n}\n')
