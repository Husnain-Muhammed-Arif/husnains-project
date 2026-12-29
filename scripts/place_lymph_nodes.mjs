// Finds a free place for every lymph node of the chest and armpit. Writes scripts/drawn/lymph-nodes.json, for draw_lymph_nodes.py.
// node scripts/place_lymph_nodes.mjs [abdomen|pelvis]    Their groups are in scripts/abdomen/nodes.mjs and scripts/pelvis/nodes.mjs.
//
// Where they should be comes from two places. from "z": the nodes of Z-Anatomy, moved to fit our bones.
// from a book: along the vessels that the book names, because Z-Anatomy has them in another place or not at all.
// Then each node goes to the nearest spot where it runs through nothing. A spot is [x, height, front] in millimetres.
import { readFileSync, writeFileSync } from 'node:fs'
import { BufferAttribute, BufferGeometry, DoubleSide, Ray, Vector3 } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { MeshBVH } from 'three-mesh-bvh'

const MUSCLES = ['pectoralis-major', 'pectoralis-minor']
const LUNGS = ['right-lung', 'left-lung', 'pleura']
// both: made for the left, and mirrored for the right. through: parts that these nodes may lie in.
const CHEST = {
  // Moore 383, Gray's 761: the five groups of the armpit. In Z-Anatomy the first is right. Its "infraclavicular" nodes lie
  // where the books put the apical ones, and nothing lies along the axillary vein.
  'axillary-nodes': {
    both: true,
    heads: {
      pectoral: [[115, 1281, 114], [119, 1250, 136], [120, 1260, 125], [116, 1266, 131]],
      subscapular: [[128, 1303, 80], [127, 1288, 76], [128, 1272, 70], [131, 1255, 66], [133, 1240, 62], [133, 1226, 60]],
      humeral: [[122, 1304, 88], [129, 1292, 88], [136, 1278, 88], [141, 1264, 88]],
      central: [[116, 1312, 104], [121, 1304, 100], [117, 1296, 104]],
      apical: [[80, 1341, 104], [86, 1335, 101], [92, 1332, 101], [98, 1328, 100]],
    },
  },
  // Moore 339 and 383: beside the cephalic vein, where it dives between deltoid and pectoralis major.
  'infraclavicular-nodes': { both: true, heads: { all: [[124, 1328, 113], [132, 1324, 116], [139, 1321, 111]] }, through: MUSCLES },
  'interpectoral-nodes': { both: true, heads: { all: [[116, 1280, 136], [105, 1260, 154], [111, 1293, 134], [105, 1278, 145]] }, through: MUSCLES },
  'parasternal-nodes': {
    sides: true, through: ['pleura', 'transversus-thoracis', 'internal-intercostals'],
    heads: { all: [[20, 1308, 156], [16, 1290, 167], [18, 1273, 173], [22, 1250, 180], [22, 1235, 184], [23, 1221, 189], [23, 1205, 194]] },
  },
  'intercostal-nodes': {
    sides: true, through: ['pleura', 'innermost-intercostals', 'internal-intercostals'],
    heads: {
      all: [[18, 1373, 73], [17, 1359, 63], [16, 1340, 57], [16, 1317, 47], [16, 1292, 42], [16, 1266, 37], [17, 1239, 40], [18, 1212, 43], [19, 1184, 46], [19, 1155, 54], [21, 1122, 64]],
    },
  },
  'diaphragmatic-nodes': { heads: { all: [[4, 1186, 118], [-13, 1187, 99], [-29, 1194, 117], [16, 1183, 102], [-7, 1190, 129], [36, 1186, 125]] }, through: ['pleura'] },
  // Gray's 183: in front of the brachiocephalic veins.
  'brachiocephalic-nodes': { heads: { all: [[-20, 1342, 118], [-16, 1332, 128], [-25, 1327, 126], [0, 1327, 124], [12, 1337, 122]] }, through: ['pleura', 'thymus'] },
  'paratracheal-nodes': {
    heads: { all: [[-12, 1359, 100], [-12, 1348, 97], [-12, 1338, 94], [-12, 1327, 91], [10, 1359, 100], [11, 1348, 97], [11, 1338, 94]] }, through: ['pleura'],
  },
  // Moore 604: superior above the main bronchi, inferior in the angle below the end of the windpipe.
  'tracheobronchial-nodes': {
    heads: {
      superior: [[-14, 1317, 88], [-12, 1318, 82], [-9, 1317, 96], [10, 1318, 94], [11, 1318, 83]],
      inferior: [[0, 1290, 84], [6, 1285, 82], [-6, 1287, 84], [12, 1279, 82], [3, 1279, 84], [-2, 1296, 93]],
    },
    through: ['pleura'],
  },
  // Bailey 999, stations 5 and 6: under and beside the arch of the aorta.
  'aortic-nodes': { heads: { all: [[27, 1311, 102], [22, 1302, 100], [31, 1322, 108]] }, through: LUNGS },
  // Moore 604: at the hilum, where the bronchi enter the lung. In none of our models.
  'bronchopulmonary-nodes': {
    heads: {
      right: [[-34, 1290, 88], [-38, 1278, 90], [-36, 1262, 74], [-40, 1250, 84], [-30, 1277, 70]],
      left: [[44, 1282, 84], [50, 1275, 70], [52, 1258, 78], [48, 1262, 90], [56, 1270, 92]],
    },
    through: LUNGS,
  },
  'intrapulmonary-nodes': {
    long: 5.5,
    heads: {
      right: [[-48, 1298, 77], [-59, 1239, 111], [-52, 1232, 69], [-55, 1257, 38], [-78, 1243, 36], [-53, 1192, 49], [-36, 1294, 140]],
      left: [[57, 1343, 90], [65, 1317, 83], [67, 1289, 111], [87, 1257, 105], [90, 1226, 122], [74, 1227, 86], [56, 1246, 51], [49, 1205, 38], [84, 1196, 73], [36, 1171, 53], [80, 1237, 158], [42, 1267, 34], [96, 1187, 75]],
    },
    through: LUNGS,
  },
  // Moore 691: behind the lower food pipe, and in front of it and beside it.
  'posterior-mediastinal-nodes': {
    heads: { all: [[-8, 1292, 74], [9, 1278, 72], [-8, 1262, 72], [-8, 1230, 76], [9, 1214, 80], [-7, 1200, 82], [10, 1187, 86]] }, through: ['pleura'],
  },
}
const place = process.argv[2] // empty: the chest and armpit
const GROUPS = place ? (await import(`./${place}/nodes.mjs`)).GROUPS : CHEST
const LONG = 8 // Gray's 52: 1 to 25 mm
const ROOM = 0.24 // half the width of a node, for a length of 1

const SIZE = { 5121: Uint8Array, 5123: Uint16Array, 5125: Uint32Array }
const parts = new Map()
for (const region of place ? [place] : ['chest', 'left-upper-arm']) {
  for (const layer of ['bones', 'muscles', 'arteries', 'veins', 'nerves', 'organs']) {
    let glb
    try { glb = readFileSync(`public/models/${region}/${layer}.glb`) } catch { continue }
    const length = glb.readUInt32LE(12)
    const model = JSON.parse(glb.subarray(20, 20 + length))
    const list = (id, Type, each) => {
      const a = model.accessors[id]
      const start = glb.byteOffset + 28 + length + (model.bufferViews[a.bufferView].byteOffset ?? 0) + (a.byteOffset ?? 0)
      return new Type(glb.buffer.slice(start, start + a.count * each * Type.BYTES_PER_ELEMENT))
    }
    for (const node of model.nodes) {
      const { partId, alone } = node.extras ?? {}
      if (node.mesh === undefined || (alone && place !== 'pelvis') || partId in GROUPS) continue
      for (const { indices, attributes } of model.meshes[node.mesh].primitives) {
        const g = new BufferGeometry()
        g.setAttribute('position', new BufferAttribute(list(attributes.POSITION, Float32Array, 3), 3))
        g.setIndex(new BufferAttribute(new Uint32Array(list(indices, SIZE[model.accessors[indices].componentType], 1)), 1))
        g.computeBoundingBox()
        parts.set(`${partId} ${region}`, { partId, g, bvh: new MeshBVH(g.clone()) })
      }
    }
  }
}

// Every spot within reach of a node, the nearest first.
const STEPS = []
for (let x = -16; x <= 16; x++) for (let y = -16; y <= 16; y++) for (let z = -16; z <= 16; z++) if (x * x + y * y + z * z <= 256) STEPS.push(new Vector3(x, y, z))
STEPS.sort((a, b) => a.lengthSq() - b.lengthSq())
const LINES = [new Vector3(0.31, 0.93, 0.2), new Vector3(-0.8, 0.1, 0.59)].map((v) => v.normalize())

const taken = []
const out = {}
for (const [id, { both, sides, heads, through = [], long = LONG }] of Object.entries(GROUPS)) {
  const firm = [...parts.values()].filter((p) => !through.includes(p.partId))
  const wall = new MeshBVH(mergeGeometries(firm.map(({ g }) => { const c = new BufferGeometry(); c.setAttribute('position', g.attributes.position); c.setIndex(g.index); return c })))
  const room = (ROOM * long) / 1000
  const inside = (p) => firm.some(({ g, bvh }) => g.boundingBox.containsPoint(p) && LINES.every((v) => bvh.raycast(new Ray(p, v), DoubleSide).length % 2 === 1))
  out[id] = {}
  for (const [head, spots] of Object.entries(heads)) {
    const all = sides ? [...spots, ...spots.map(([x, y, z]) => [-x, y, z])] : spots
    const found = []
    for (const spot of all) {
      const start = new Vector3(...spot)
      let near
      const step = STEPS.find((s) => {
        const p = start.clone().add(s).divideScalar(1000)
        if (taken.some((t) => t.distanceTo(p) < 0.0065)) return false
        near = wall.closestPointToPoint(p, {}, 0, 0.03)
        return !(near && near.distance < room) && !inside(p)
      })
      if (!step) { console.log('NO ROOM', id, head, spot); continue }
      const p = start.clone().add(step)
      taken.push(p.clone().divideScalar(1000))
      const flat = near ? near.point.clone().multiplyScalar(1000).sub(p).normalize() : new Vector3(0, 0, 1)
      found.push({ at: p.toArray(), flat: flat.toArray().map((n) => +n.toFixed(3)), long, moved: +step.length().toFixed(1) })
    }
    const whole = both ? [...found, ...found.map((n) => ({ ...n, at: [-n.at[0], n.at[1], n.at[2]], flat: [-n.flat[0], n.flat[1], n.flat[2]] }))] : found
    out[id][head] = whole
    console.log(id, head, whole.length, 'moved', found.map((n) => n.moved).join(' '))
  }
}
writeFileSync(`scripts/drawn/lymph-nodes${place ? `-${place}` : ''}.json`, JSON.stringify(out))
