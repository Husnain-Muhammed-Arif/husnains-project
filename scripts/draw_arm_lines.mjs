// The short joints between the corrected vessels and nerves of the arm, and three veins that no model has in the right
// place: the superficial venous arch of the palm (Moore page 475) and the two circumflex humeral veins. Each is drawn
// beside its artery, as deep veins run.
// Points are in the space of the app, in metres. Writes scripts/drawn_nerves.json, which export_soft_parts.py turns into
// tubes ("lines" in the parts list).
// node scripts/draw_arm_lines.mjs
import { readFileSync, writeFileSync } from 'node:fs'

// The middle of the superficial palmar arch and of its branches to the fingers (Open3DModel, mirrored).
const ARCH = [
  [0.2384, 0.8212, 0.1271], [0.2392, 0.8151, 0.1298], [0.2399, 0.8079, 0.1312], [0.2409, 0.8005, 0.1328], [0.2421, 0.7929, 0.1337],
  [0.2448, 0.7855, 0.1344], [0.2496, 0.7793, 0.1353], [0.2532, 0.7776, 0.1354], [0.2582, 0.7781, 0.1353], [0.2652, 0.7804, 0.1361],
  [0.2713, 0.7852, 0.1369], [0.2728, 0.7894, 0.1363], [0.271, 0.7977, 0.1342], [0.2679, 0.8052, 0.1327], [0.2653, 0.8131, 0.1305],
  [0.2638, 0.8193, 0.1271], [0.2644, 0.8256, 0.1225],
]
const BESIDE = 0.0016 // how far a vein lies from its artery
/** A line beside another one, on the inside of the bow. */
const beside = (line, middle) => line.map(([x, y, z], i) => {
  const [a, b] = [line[Math.max(0, i - 1)], line[Math.min(line.length - 1, i + 1)]]
  const long = Math.hypot(b[0] - a[0], b[1] - a[1])
  let [u, v] = [-(b[1] - a[1]) / long, (b[0] - a[0]) / long]
  if ((middle[0] - x) * u + (middle[1] - y) * v < 0) [u, v] = [-u, -v]
  return [x + u * BESIDE, y + v * BESIDE, z]
})
const arch = beside(ARCH, [0.256, 0.803])

const LINES = {
  // To the superficial palmar branch of the radial artery
  'superficial-palmar-arch': [[[0.2645, 0.8262, 0.1222], [0.2648, 0.829, 0.1213], [0.2651, 0.8318, 0.1203]]],
  // From the end of the ulnar artery to the deep arch
  'deep-palmar-arch': [[[0.2381, 0.8226, 0.1258], [0.2412, 0.8212, 0.1247], [0.2447, 0.8198, 0.1238], [0.2453, 0.8185, 0.1236]]],
  // From the arch to the artery at the lateral side of the index finger
  'common-palmar-digital-arteries': [[[0.2713, 0.7852, 0.1369], [0.2711, 0.7836, 0.1342], [0.2706, 0.7818, 0.1314], [0.2724, 0.7804, 0.1305]]],
  // To the common palmar digital arteries, which they join
  'palmar-metacarpal-arteries': [
    [[0.2544, 0.76, 0.1322], [0.2543, 0.7584, 0.1337], [0.2541, 0.7565, 0.1362], [0.254, 0.7548, 0.1385]],
    [[0.2689, 0.7625, 0.1338], [0.2691, 0.7612, 0.135], [0.2697, 0.7603, 0.1367]],
  ],
  'superficial-venous-arch': [
    [[0.2364, 0.829, 0.1221], [0.2377, 0.8262, 0.1243], ...arch.slice(0, -1), [0.2631, 0.8262, 0.1228], [0.2636, 0.8335, 0.1202]],
    [arch[9], [0.2655, 0.7745, 0.1361], [0.2668, 0.7681, 0.1364], [0.2683, 0.762, 0.1362], [0.2692, 0.7588, 0.1356], [0.2696, 0.7575, 0.1365]],
    [arch[7], [0.2512, 0.7757, 0.1349], [0.2515, 0.7694, 0.1348], [0.2521, 0.7625, 0.1366], [0.2524, 0.7563, 0.1382], [0.2526, 0.75, 0.1396], [0.2532, 0.744, 0.1402], [0.2545, 0.7385, 0.1391], [0.2558, 0.7328, 0.1378]],
    [arch[5], [0.2456, 0.7806, 0.1343], [0.2437, 0.7736, 0.1346], [0.242, 0.7685, 0.1347], [0.2404, 0.7667, 0.1344], [0.2397, 0.7641, 0.1372]],
    [arch[3], [0.2407, 0.7975, 0.133], [0.2378, 0.7925, 0.1324], [0.2352, 0.7859, 0.1318], [0.2331, 0.7787, 0.133], [0.2311, 0.7711, 0.1347], [0.2285, 0.7625, 0.1362], [0.2256, 0.7562, 0.1374], [0.2243, 0.7535, 0.1381]],
  ],
  'ulnar-veins': [
    [[0.244, 0.8135, 0.1238], [0.2434, 0.814, 0.1247], [0.2425, 0.815, 0.1262]],
    [[0.2192, 1.0062, 0.0832], [0.2188, 1.0045, 0.0843], [0.2183, 1.003, 0.0852]],
  ],
  'radial-veins': [[[0.2215, 1.0365, 0.0884], [0.222, 1.032, 0.0874], [0.2228, 1.0285, 0.0857], [0.2234, 1.0255, 0.0847]]],
  'brachial-veins': [[[0.1525, 1.255, 0.0898], [0.151, 1.2558, 0.091], [0.1494, 1.2565, 0.0926]]],
  'anterior-circumflex-humeral-vein': [[
    [0.136, 1.2955, 0.0948], [0.1372, 1.2955, 0.09], [0.1392, 1.2957, 0.0852], [0.1427, 1.296, 0.0822], [0.1461, 1.2964, 0.0804], [0.1493, 1.2959, 0.0797], [0.1554, 1.2968, 0.081],
    [0.161, 1.2961, 0.0829], [0.1665, 1.2975, 0.0846], [0.171, 1.2991, 0.0869], [0.1769, 1.3008, 0.0874], [0.1823, 1.3025, 0.0853],
  ]],
  'posterior-circumflex-humeral-vein': [[
    [0.1338, 1.3055, 0.0945], [0.1347, 1.3045, 0.09], [0.1361, 1.3036, 0.0856], [0.1401, 1.3025, 0.0819], [0.1441, 1.301, 0.0785], [0.1479, 1.2997, 0.076], [0.1522, 1.2988, 0.0736], [0.1559, 1.2983, 0.0712],
    [0.16, 1.2974, 0.0674], [0.1641, 1.2961, 0.062], [0.1676, 1.2974, 0.0594], [0.1719, 1.2997, 0.0591], [0.1762, 1.3013, 0.0594], [0.1799, 1.3029, 0.0606], [0.184, 1.3044, 0.0629], [0.1878, 1.3072, 0.0733],
  ]],
  // Its first piece: from the brachial artery just below the teres major, behind the coracobrachialis, to the radial nerve
  'profunda-brachii-artery': [[[0.1534, 1.2475, 0.0782], [0.1555, 1.2455, 0.0742], [0.16, 1.2425, 0.0705], [0.1665, 1.239, 0.067], [0.174, 1.235, 0.0635], [0.1815, 1.231, 0.06], [0.1875, 1.2275, 0.0575], [0.1912, 1.2245, 0.0563], [0.1929, 1.2215, 0.0556]]],
  'superior-ulnar-collateral-artery': [[[0.1672, 1.195, 0.074], [0.168, 1.193, 0.0752], [0.1686, 1.1915, 0.076]]],
  // It leaves the ulnar nerve in the middle of the forearm (Gray's 799)
  'ulnar-palmar-branch': [[[0.21, 0.9225, 0.0948], [0.2087, 0.915, 0.095], [0.208, 0.907, 0.0946], [0.2076, 0.901, 0.0942]]],
  'thoracodorsal-artery': [[[0.1262, 1.297, 0.0832], [0.1276, 1.2964, 0.0831], [0.1292, 1.295, 0.0828]]],
  // The vein beside the second metacarpal, to the deep arch it drains into
  'palmar-digital-veins': [[[0.2671, 0.7813, 0.1256], [0.267, 0.7828, 0.1254], [0.2669, 0.7848, 0.125], [0.2668, 0.7872, 0.1244]]],
  // From its upper piece to the piece that reaches the wrist
  'posterior-antebrachial-cutaneous': [[[0.2451, 0.942, 0.057], [0.2449, 0.9385, 0.058], [0.2428, 0.9315, 0.0605], [0.2407, 0.925, 0.0628], [0.24, 0.9205, 0.0643], [0.2404, 0.916, 0.0657]]],
}
const path = new URL('./drawn_nerves.json', import.meta.url)
const all = JSON.parse(readFileSync(path, 'utf8'))
for (const [id, lines] of Object.entries(LINES)) {
  if (lines.length) all[id] = lines.map((l) => l.map(([x, y, z]) => [x, -z, y].map((v) => Number(v.toFixed(5)))))
}
const text = Object.entries(all).map(([id, lines]) => `  ${JSON.stringify(id)}: [\n${lines.map((l) => '    ' + JSON.stringify(l).replaceAll(',', ', ')).join(',\n')}\n  ]`)
writeFileSync(path, `{\n${text.join(',\n')}\n}\n`)
