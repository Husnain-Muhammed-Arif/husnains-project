import { PARTS, partById } from './parts.js'
import { ABDOMEN_NODES, ABDOMEN_ORGANS } from './abdomen-topics.js'
import { PELVIS_NODES, PELVIS_ORGANS } from './pelvis-topics.js'
import { TOPICS } from './topics.js'

// Isolate mode: something important is shown alone, with nothing but its parts. The organs are here (those of the abdomen in abdomen-topics.js), the rest is in topics.js.
// These are the cards of its menu. A new kind starts with a row here. one: what a single topic is called.
export const KINDS = [
  { id: 'organ', name: 'Organs', one: 'Organ', text: 'Heart, lungs, esophagus and more. Look inside, and see how they work.' },
  { id: 'muscles', name: 'Muscles', one: 'Muscle group', text: 'Groups that work together, such as the rotator cuff.' },
  { id: 'nerves', name: 'Nerves', one: 'Nerve', text: 'Each nerve with every muscle it supplies, and the spinal cord.' },
  { id: 'joints', name: 'Bones and joints', one: 'Joint', text: 'Which bones meet, what holds them, and how they move.' },
  { id: 'spaces', name: 'Fossae and canals', one: 'Space', text: 'The borders of a space, and what runs through it.' },
  { id: 'vessels', name: 'Vessels', one: 'Vessels', text: 'Arteries and veins, from start to end.' },
]
export const kindById = new Map(KINDS.map((k) => [k.id, k]))

// also: other names, for the search. regions: where it stands in the list, and the regions that open for it.
// parts: in the order of Previous and Next. bare: these show without their small branches, which would stick out.
// trim: these are cut off outside the box (viewer/trimmed.js), so only their start shows.
// around: not part of the organ, but always there like glass, because loose parts say nothing without their surroundings.
// bones: hidden, until the student taps Show bones. Then they are like glass.
// about: only cases about these parts belong to it. Without it: about any of its parts.
// inside: for the button See inside. start: it is on from the start. through: these turn see-through. hide: these go. words: other words for the button, on and off.
// injuries: in Injury mode. The cases are found by the part they are about, plus those in `cases`.
// place: the region it stands under in the list, if that is not `regions`. side: 'palm', 'back', 'lateral' or 'medial', how the student first sees it.
// Its page is `organ-<id>` in notes/book/organ-pages.js, its tour in organ-tours.js, its questions in organ-questions.js.
const CHAMBERS = ['right-atrium', 'right-ventricle', 'left-atrium', 'left-ventricle']
const CORONARY = ['left-coronary-artery', 'anterior-interventricular-artery', 'circumflex-artery', 'right-coronary-artery', 'posterior-interventricular-artery']
const CARDIAC_VEINS = ['coronary-sinus', 'great-cardiac-vein', 'middle-cardiac-vein', 'posterior-veins-of-left-ventricle', 'small-cardiac-vein']
const LUNG_VESSELS = ['pulmonary-trunk', 'right-pulmonary-artery', 'left-pulmonary-artery', 'right-pulmonary-veins', 'left-pulmonary-veins']
const GREAT = ['superior-vena-cava', 'inferior-vena-cava', ...LUNG_VESSELS, 'ascending-aorta', 'aortic-arch']

const CHEST_NODES = [
  'axillary-nodes', 'infraclavicular-nodes', 'interpectoral-nodes', 'parasternal-nodes', 'intercostal-nodes', 'diaphragmatic-nodes',
  'intrapulmonary-nodes', 'bronchopulmonary-nodes', 'tracheobronchial-nodes', 'paratracheal-nodes',
  'aortic-nodes', 'brachiocephalic-nodes', 'posterior-mediastinal-nodes',
]
export const LYMPH_NODES = [...CHEST_NODES, ...ABDOMEN_NODES, ...PELVIS_NODES]

const ORGAN_ROWS = [
  {
    id: 'heart',
    name: 'Heart',
    also: ['cardiac'],
    regions: ['chest'],
    parts: [
      ...CHAMBERS, 'tricuspid-valve', 'pulmonary-valve', 'mitral-valve', 'aortic-valve', 'papillary-muscles-right', 'papillary-muscle-left', 'pericardium',
      ...CORONARY, ...CARDIAC_VEINS, ...GREAT,
    ],
    bare: GREAT,
    trim: [
      { parts: LUNG_VESSELS, box: [[-46, 66], [1212, 1312], [60, 200]] },
      { parts: ['inferior-vena-cava'], box: [[-100, 100], [1165, 1400], [0, 200]] },
    ],
    inside: { through: [...CHAMBERS, ...CORONARY, ...CARDIAC_VEINS, ...GREAT], hide: ['pericardium'] },
    injuries: [
      'infarct-anterior', 'infarct-inferior', 'infarct-lateral', 'cardiac-tamponade', 'heart-contusion', 'heart-block', 'aortic-stenosis', 'mitral-stenosis',
      'mitral-regurgitation', 'septal-defect', 'aortic-dissection', 'aortic-aneurysm',
    ],
    cases: ['case-bypass'],
  },
  {
    id: 'lungs',
    name: 'Lungs and airways',
    also: ['airway', 'bronchial tree', 'respiratory'],
    regions: ['chest'],
    parts: ['right-lung', 'left-lung', 'pleura', 'trachea', 'main-bronchi', 'lobar-bronchi', 'segmental-bronchi-right', 'segmental-bronchi-left', ...LUNG_VESSELS],
    bare: LUNG_VESSELS,
    inside: { through: ['right-lung', 'left-lung'], hide: ['pleura'] },
    injuries: [
      'pneumothorax', 'tension-pneumothorax', 'open-pneumothorax', 'hemothorax', 'pleural-effusion', 'lung-contusion', 'inhaled-object', 'bronchus-tear',
      'pancoast-tumor', 'pulmonary-embolism',
    ],
    cases: [],
  },
  {
    id: 'food-pipe',
    name: 'Esophagus',
    also: ['food pipe', 'oesophagus', 'gullet'],
    regions: ['chest'],
    parts: ['esophagus'],
    injuries: ['food-stuck', 'esophagus-rupture'],
    cases: [],
  },
  { id: 'thymus', name: 'Thymus', regions: ['chest'], parts: ['thymus'], injuries: [], cases: [] },
  {
    id: 'lymph-nodes',
    name: 'Lymph nodes',
    also: ['lymph glands', 'lymphatic', 'lymphoid', 'lymph'],
    regions: ['chest'],
    parts: [...CHEST_NODES, 'thoracic-duct'],
    bare: ['thoracic-duct'],
    around: ['trachea', 'main-bronchi', 'lobar-bronchi', 'right-lung', 'left-lung', 'superior-vena-cava', 'brachiocephalic-veins', 'subclavian-veins', 'internal-jugular-veins'],
    trim: [{ parts: ['internal-jugular-veins'], box: [[-100, 100], [1300, 1395], [0, 200]] }],
    injuries: [],
    cases: [],
  },
]

export const ORGANS = [...ORGAN_ROWS, ...ABDOMEN_ORGANS, ...PELVIS_ORGANS].map((o) => ({ kind: 'organ', ...o }))
// Everything that can be shown alone. In the code each of them is called an organ, and saved notes say so too.
export const ISOLATED = [...ORGANS, ...TOPICS]
export const organById = new Map(ISOLATED.map((o) => [o.id, o]))
export const ofKind = (kind) => ISOLATED.filter((o) => o.kind === kind)

// The parts of an organ under the names of their groups: [[group, parts]].
export const groupsOf = (organ) => [...Map.groupBy(organ.parts.map((id) => partById.get(id)), (p) => p.group)]

const none = new Set()
// The parts that are not drawn. asked: parts from outside the organ that are needed for a moment. away: parts that cover them.
export function hiddenBeside(organ, inside, asked = none, away = []) {
  const hide = new Set([...(inside ? organ.inside.hide : none), ...away])
  return new Set(PARTS.map((p) => p.id).filter((id) => !asked.has(id) && !organ.around?.includes(id) && (!organ.parts.includes(id) || hide.has(id))))
}
