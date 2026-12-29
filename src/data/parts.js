import leftHandBones from './leftHandBones.json' with { type: 'json' }
import leftHandSoftParts from './leftHandSoftParts.json' with { type: 'json' }
import leftUpperArmBones from './leftUpperArmBones.json' with { type: 'json' }
import leftUpperArmSoftParts from './leftUpperArmSoftParts.json' with { type: 'json' }
import chestParts from './chestParts.json' with { type: 'json' }
import abdomenParts from './abdomenParts.json' with { type: 'json' }
import backParts from './backParts.json' with { type: 'json' }
import pelvisParts from './pelvisParts.json' with { type: 'json' }

// The master list of parts. The viewer, notes, quiz and search all read from here.

// Outside to inside. start: how each layer looks when the app opens.
export const LAYERS = [
  { id: 'skin', name: 'Skin', color: '#d9a27f', start: 'hidden' },
  { id: 'veins', name: 'Veins', color: '#4a72c9', start: 'shown' },
  { id: 'arteries', name: 'Arteries', color: '#d3282c', start: 'shown' },
  { id: 'nerves', name: 'Nerves', color: '#f2d04a', start: 'shown' },
  { id: 'muscles', name: 'Muscles', color: '#a8413a', start: 'shown' },
  { id: 'ligaments', name: 'Ligaments', color: '#b9c7b4', start: 'hidden' },
  { id: 'bones', name: 'Bones', color: '#e8dcc2', start: 'shown' },
  { id: 'organs', name: 'Organs', color: '#c77f8a', start: 'shown' },
]

function boneGroup(id) {
  if (id === 'clavicle' || id === 'scapula') return 'Bone of the pectoral girdle'
  if (id === 'humerus') return 'Bone of the arm'
  if (id === 'radius' || id === 'ulna') return 'Bone of the forearm'
  if (id.startsWith('metacarpal')) return 'Metacarpal bone (palm)'
  if (id.includes('phalanx')) return 'Phalanx (finger)'
  return 'Carpal bone (wrist)'
}

const bonesOf = (list) => list.map(({ id, name }) => ({ id, name, group: boneGroup(id), layer: 'bones' }))
// mirrored: taken from a right hand and turned into a left one by us.
const softOf = (list) => list.map(({ id, name, group, layer, mirrored = false }) => ({ id, name, group, layer, mirrored }))

// The parts of each region. A row with "partOf" is a piece of a part of another region, such as a nerve that runs on
// above the elbow. It stays one part, with one note. Each region has its own piece in its files.
const ROWS = {
  'left-hand': leftHandSoftParts,
  'left-upper-arm': leftUpperArmSoftParts,
  chest: chestParts,
  abdomen: abdomenParts,
  back: backParts,
  pelvis: pelvisParts,
}
// The right arm is the left one, mirrored by the app (viewer/mirror.js). So it has the same parts, files and notes, and a
// part has one ID for both arms. Parts only name the left regions.
const MIRRORED = { 'right-upper-arm': 'left-upper-arm', 'right-hand': 'left-hand' }
export const modelOf = (region) => MIRRORED[region] ?? region
export const isMirrored = (region) => region in MIRRORED
// The regions of the other arm, or the same ones. arm: left or right.
export const onArm = (regions, arm) => regions.map((r) => (Object.keys(MIRRORED).find((right) => arm === 'right' && MIRRORED[right] === r)) ?? (arm === 'left' ? modelOf(r) : r))
// Which arms are open: [], ['left'], ['right'] or both.
export const armsOf = (regions) => [regions.some((r) => Object.values(MIRRORED).includes(r)) && 'left', regions.some(isMirrored) && 'right'].filter(Boolean)
// Can this part be seen in one of these regions?
export const isIn = (part, regions) => regions.some((r) => part.regions.includes(modelOf(r)))

const alsoIn = (id) => Object.keys(ROWS).filter((region) => ROWS[region].some((p) => p.partOf && p.id === id))
const partsIn = (region, bones, side) =>
  [...bonesOf(bones), ...softOf(ROWS[region].filter((p) => !p.partOf))].map((p) => ({ ...p, region, regions: [region, ...alsoIn(p.id)], side }))

// The region of a part is also the name of its folder in public/models. regions: all it can be seen in.
export const PARTS = [
  ...partsIn('left-hand', leftHandBones, 'Left'),
  ...partsIn('left-upper-arm', leftUpperArmBones, 'Left'),
  ...partsIn('chest', [], null), // both sides of the body
  ...partsIn('abdomen', [], null),
  ...partsIn('back', [], null),
  ...partsIn('pelvis', [], null),
]

// The side of the body this part is on: Left or Right. Null when the open regions show it on both sides.
const BOTH_SIDES = ['chest', 'abdomen', 'back', 'pelvis']
export function sideIn(part, open) {
  if (!part.side || part.regions.some((r) => BOTH_SIDES.includes(r) && open.includes(r))) return null
  const arms = armsOf(open.filter((r) => part.regions.includes(modelOf(r))))
  return arms.length === 1 && arms[0] === 'right' ? 'Right' : arms.length === 2 ? null : part.side
}

// Too thin or too deep for a finger on a phone: a Find it exam does not ask for these.
// The basivertebral veins lie in the bones, and the nuchal ligament is a sheet seen from its edge.
// The valves and the muscles in the heart, the bronchi in the lungs and the pleura around them are covered. A tap goes through the pleura and the omenta.
export const HARD_TO_TAP = new Set([
  'interspinous-ligaments', 'tricuspid-valve', 'mitral-valve', 'pulmonary-valve', 'aortic-valve', 'papillary-muscles-right', 'papillary-muscle-left', 'pericardium',
  'main-bronchi', 'lobar-bronchi', 'segmental-bronchi-right', 'segmental-bronchi-left', 'pleura', 'greater-omentum', 'lesser-omentum',
  'spinal-dura', 'basivertebral-veins', 'filum-terminale', 'nuchal-ligament',
])

// The heads and parts of muscles and organs. A second tap on a muscle or organ selects one. They are not in PARTS, so exams, lists and
// Injury mode go on with whole muscles. whole: the muscle. number: its place in the "heads" of the parts list.
const lower = (name) => name.toLowerCase().replace(/\b[ctls]\d+\b/g, (level) => level.toUpperCase()) // "vertebra C5"
const HEAD_NAMES = new Map(Object.values(ROWS).flat().filter((p) => !p.partOf).map((p) => [p.id, p.heads ?? []]))
export const HEADS = PARTS.flatMap(({ id: whole, name: muscle, layer, region, regions, side }) =>
  (HEAD_NAMES.get(whole) ?? []).map(({ id, name }, i) => ({
    id, name, short: name.replace(/ of .*/, ''), group: `Part of the ${lower(muscle)}`, layer, mirrored: false, region, regions, side, whole, number: i + 1,
  })),
)

// What to call something that has parts, in the texts of the app.
const KIND = { organs: 'organ', bones: 'bone', ligaments: 'ligament', nerves: 'nerve', arteries: 'artery', veins: 'vein' }
const KIND_OF_ITS_OWN = { 'spinal-cord': 'spinal cord', 'cauda-equina': 'cauda equina', 'filum-terminale': 'filum terminale', 'internal-vertebral-venous-plexus': 'plexus', 'external-vertebral-venous-plexus': 'plexus' }
export const kindOf = (part) => KIND_OF_ITS_OWN[part.whole ?? part.id] ?? (part.group.startsWith('Lymph node') ? 'group' : (KIND[part.layer] ?? 'muscle'))

// Both the parts and the heads.
export const partById = new Map([...PARTS, ...HEADS].map((p) => [p.id, p]))
export const wholeOf = (id) => partById.get(id)?.whole ?? id
const headsByMuscle = Map.groupBy(HEADS, (h) => h.whole)
const NO_HEADS = []
export const headsOf = (id) => headsByMuscle.get(wholeOf(id)) ?? NO_HEADS

const inRegion = new Set(PARTS.flatMap((p) => p.regions.map((r) => `${r} ${p.layer}`)))
// Does this region have this layer already?
export const hasLayer = (region, layer) => inRegion.has(`${modelOf(region)} ${layer}`)
export const layersOf = (regions) => LAYERS.filter((l) => regions.some((r) => hasLayer(r, l.id)))
