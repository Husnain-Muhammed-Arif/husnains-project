// Ducts and nerves of the abdomen that none of our models has, or not in a place that fits our own organs. Drawn, not
// measured, past the shapes of our own model. Points in mm in the space of the bones (x left, y back, z up).
//
// - Bile ducts: Moore 5, "Biliary Ducts and Gallbladder". The two hepatic ducts leave the liver at the porta hepatis and
//   join. The cystic duct from the neck of the gallbladder joins them. The bile duct runs down behind the superior part
//   of the duodenum, then in a groove on the back of the head of the pancreas, and meets the main pancreatic duct at the
//   descending part of the duodenum.
//
// Adds the lines to scripts/drawn_nerves.json (metres): node scripts/draw_abdomen_lines.mjs
import { readFileSync, writeFileSync } from 'node:fs'

const FILE = new URL('drawn_nerves.json', import.meta.url)
export const LINES = {
  'bile-ducts': [
    [[-58, -140, 1121], [-47, -142, 1119], [-38, -142, 1115], [-33, -139, 1111]], // right hepatic duct
    [[4, -152, 1133], [-6, -151, 1131], [-17, -150, 1124], [-27, -147, 1115], [-33, -139, 1111]], // left hepatic duct
    [[-33, -139, 1111], [-32, -132, 1108], [-31, -123, 1104], [-30, -115, 1097]], // common hepatic duct
    [[-42, -135, 1103], [-40, -131, 1107], [-36, -124, 1107], [-32, -118, 1102], [-30, -115, 1097]], // cystic duct
    [[-30, -115, 1097], [-30, -111, 1089], [-32, -110, 1080], [-33, -113, 1070], [-35, -117, 1060], [-38, -121, 1052], [-46, -128, 1043]], // bile duct
  ],
}

if (process.argv[1]?.endsWith('draw_abdomen_lines.mjs')) {
  const all = JSON.parse(readFileSync(FILE, 'utf8'))
  for (const [id, lines] of Object.entries(LINES)) all[id] = lines.map((line) => line.map((p) => p.map((v) => Math.round(v * 100) / 1e5)))
  writeFileSync(FILE, '{\n' + Object.entries(all).map(([id, lines]) => `  ${JSON.stringify(id)}: [\n${lines.map((l) => '    ' + JSON.stringify(l).replaceAll(',', ', ')).join(',\n')}\n  ]`).join(',\n') + '\n}\n')
  console.log('Drawn:', Object.keys(LINES).join(', '))
}
