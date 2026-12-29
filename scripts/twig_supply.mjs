// Writes where the small branches of each vessel and nerve go, for grow_twigs.py. From src/data/relations.js,
// and for the fingers, wrist and skin from the facts in the notes ("Supplies", "Position").
// Usage: node scripts/twig_supply.mjs <file> [region]
import { writeFileSync } from 'node:fs'
import { PARTS } from '../src/data/parts.js'
import { FEELING, NERVE_SUPPLY, relatedTo } from '../src/data/relations.js'

const FINGERS = ['skin-thumb', 'skin-index', 'skin-middle', 'skin-ring', 'skin-little']
const FOREARM = ['skin-forearm-front', 'skin-forearm-back']
const WRIST = ['scaphoid', 'lunate', 'triquetrum', 'trapezium', 'trapezoid', 'capitate', 'hamate']
const region = process.argv[3] ?? 'left-hand'
const hand = region === 'left-hand'
const chest = region === 'chest'
const abdomen = region === 'abdomen'
const back = region === 'back'
const pelvis = region === 'pelvis'
const trunk = chest || abdomen || back || pelvis
// Solid organs of the abdomen: the branches run through them, not over them.
const SOLID = ['liver', 'spleen', 'kidneys']
// The skin of the lower back is fed through the muscles of the back, so its branches belong to that region.
const arteries = pelvis ? {
  // The skin on the front and inner side of the thigh gets its arteries with the legs: the femoral artery is not in this region.
  'superior-gluteal-arteries': ['skin-buttock', 'skin-hip'],
  'inferior-gluteal-arteries': ['skin-buttock', 'skin-posterior-thigh'],
  'internal-pudendal-arteries': ['skin-perineum'],
  'inferior-rectal-arteries': ['skin-perineum'],
} : back ? {
  // The muscles it shares with its neighbours too: they have branches of their own only when that region is open.
  'dorsal-branches-segmental': ['trapezius', 'latissimus-dorsi', 'skin-shoulder-blade', 'skin-mid-back', 'skin-lower-back', 'skin-sacral'],
  'transverse-cervical-artery': ['trapezius', 'levator-scapulae', 'skin-nape'],
  'dorsal-scapular-artery': ['levator-scapulae', 'rhomboid-minor', 'rhomboid-major'],
  'posterior-intercostal-arteries': ['serratus-posterior-superior', 'serratus-posterior-inferior'],
  'occipital-arteries': ['skin-occiput', 'skin-nape'],
} : abdomen ? {
  'posterior-intercostal-arteries': ['skin-flank'],
  'subcostal-arteries': ['skin-flank'],
  'superior-epigastric-arteries': ['skin-umbilical'],
  'inferior-epigastric-arteries': ['skin-umbilical', 'skin-pubic'],
  'superficial-epigastric-arteries': ['skin-pubic', 'skin-groin'],
  'median-sacral-artery': ['sacrum'],
} : chest ? {
  // inside: the branches run through the lung, not over it.
  'right-pulmonary-artery': ['inside:right-lung'],
  'left-pulmonary-artery': ['inside:left-lung'],
  'posterior-intercostal-arteries': ['skin-mid-back', 'skin-chest-side', 'skin-shoulder-blade'],
  'internal-thoracic-arteries': ['skin-chest', 'skin-lower-chest'],
} : hand ? {
  'ulnar-recurrent-arteries': ['pronator-teres'],
  'palmar-carpal-arch': WRIST,
  'dorsal-carpal-arch': [...WRIST, 'skin-back-of-hand'],
  'dorsal-metacarpal-arteries': ['skin-back-of-hand'],
  'dorsal-digital-arteries': FINGERS,
  'proper-palmar-digital-arteries': FINGERS,
  'anterior-interosseous-artery': ['radius', 'ulna'],
} : {
  // The head of the humerus, and the ring of arteries around the elbow.
  'anterior-circumflex-humeral-artery': ['humerus'],
  'middle-collateral-artery': ['humerus'],
  'radial-collateral-artery': ['humerus'],
  'superior-ulnar-collateral-artery': ['humerus'],
  'inferior-ulnar-collateral-artery': ['humerus'],
}
const nerves = {}
const add = (list, id, target) => (list[id] ??= []).includes(target) || list[id].push(target)
const muscles = PARTS.filter((p) => p.layer === 'muscles' && p.region === region && p.id !== 'linea-alba')
for (const { id } of muscles) {
  for (const { id: artery } of relatedTo(id).find((g) => g.title === 'Blood supply')?.items ?? []) add(arteries, artery, id)
  for (const entry of NERVE_SUPPLY[id] ?? []) add(nerves, [entry].flat()[0], id)
}
// The skin of the model stores which nerve feels each spot.
const FEELS_ARM = ['superior-lateral-brachial-cutaneous', 'inferior-lateral-brachial-cutaneous', 'posterior-brachial-cutaneous', 'medial-brachial-cutaneous', 'medial-antebrachial-cutaneous']
if (!trunk) for (const nerve of hand ? Object.keys(FEELING).filter((id) => !FEELS_ARM.slice(0, 4).includes(id)) : FEELS_ARM) add(nerves, nerve, `feels:${nerve}`)
if (chest) {
  // The heart, food pipe and thymus.
  for (const { id } of PARTS.filter((p) => p.layer === 'arteries' && p.region === region)) {
    // Not on the heart sac: they would hide the arteries of the heart itself.
    for (const { id: organ } of relatedTo(id).find((g) => g.title === 'Organs it feeds')?.items ?? []) if (organ !== 'pericardium') add(arteries, id, organ)
  }
  for (const id of ['skin-chest', 'skin-shoulder-blade', 'skin-lower-chest', 'skin-chest-side', 'skin-mid-back']) add(nerves, 'intercostal-nerves', id)
  for (const id of ['skin-chest', 'skin-shoulder']) add(nerves, 'supraclavicular-nerves', id)
  add(nerves, 'intercostobrachial-nerves', 'skin-armpit')
  // The nerves of the lungs go in along the bronchi.
  for (const id of ['esophagus', 'main-bronchi']) add(nerves, 'vagus-nerves', id)
}

if (back) {
  for (const id of ['skin-nape', 'skin-shoulder-blade', 'skin-mid-back', 'skin-lower-back']) add(nerves, 'posterior-rami', id)
  add(nerves, 'greater-occipital-nerves', 'skin-occiput')
  add(nerves, 'third-occipital-nerves', 'skin-nape')
  add(nerves, 'superior-cluneal-nerves', 'skin-lower-back')
  add(nerves, 'middle-cluneal-nerves', 'skin-sacral')
  add(nerves, 'accessory-nerve', 'trapezius')
  add(nerves, 'thoracodorsal-nerve', 'latissimus-dorsi')
  for (const id of ['levator-scapulae', 'rhomboid-minor', 'rhomboid-major']) add(nerves, 'dorsal-scapular-nerve', id)
}
if (pelvis) {
  const here = (id) => PARTS.find((p) => p.id === id)?.regions.includes(region)
  for (const { id } of PARTS.filter((p) => p.layer === 'arteries' && here(p.id))) {
    for (const { id: organ } of relatedTo(id).find((g) => g.title === 'Organs it feeds')?.items ?? []) if (['urinary-bladder', 'rectum', 'anal-canal'].includes(organ)) add(arteries, id, organ)
  }
  // Muscles it shares with the abdomen: they have branches of their own only when that region is open.
  for (const id of ['iliacus', 'psoas-major']) {
    for (const { id: artery } of relatedTo(id).find((g) => g.title === 'Blood supply').items) if (here(artery)) add(arteries, artery, id)
    for (const entry of NERVE_SUPPLY[id] ?? []) if (here([entry].flat()[0])) add(nerves, [entry].flat()[0], id)
  }
  for (const id of ['superior-cluneal-nerves', 'middle-cluneal-nerves']) add(nerves, id, 'skin-buttock')
  for (const id of ['skin-posterior-thigh', 'skin-buttock', 'skin-perineum', 'skin-medial-thigh']) add(nerves, 'posterior-femoral-cutaneous-nerves', id)
  for (const id of ['skin-anterior-thigh', 'skin-hip']) add(nerves, 'lateral-femoral-cutaneous-nerves', id)
  add(nerves, 'femoral-nerves', 'skin-anterior-thigh')
  add(nerves, 'obturator-nerves', 'skin-medial-thigh')
  add(nerves, 'pudendal-nerves', 'skin-perineum')
}
if (abdomen) {
  for (const { id } of PARTS.filter((p) => p.layer === 'arteries' && p.regions.includes(region))) {
    for (const { id: organ } of relatedTo(id).find((g) => g.title === 'Organs it feeds')?.items ?? []) {
      // These two belong to the chest.
      if (!['esophagus', 'pericardium'].includes(organ)) add(arteries, id, SOLID.includes(organ) ? `inside:${organ}` : organ)
    }
  }
  for (const id of ['skin-umbilical', 'skin-flank']) add(nerves, 'intercostal-nerves', id)
  for (const id of ['skin-pubic', 'skin-flank']) add(nerves, 'subcostal-nerves', id)
  for (const id of ['skin-pubic', 'skin-groin']) add(nerves, 'iliohypogastric-nerves', id)
  add(nerves, 'ilio-inguinal-nerves', 'skin-groin')
  add(nerves, 'vagus-nerves', 'stomach')
}

const veins = pelvis ? {} : back ? {
  'external-vertebral-venous-plexus': ['multifidus', 'rotatores', 'semispinalis', 'longissimus', 'skin-mid-back', 'skin-lower-back'],
  'vertebral-veins': ['rectus-capitis-posterior-major', 'rectus-capitis-posterior-minor', 'obliquus-capitis-inferior', 'obliquus-capitis-superior', 'semispinalis'],
} : abdomen ? {
  'portal-vein': ['inside:liver'],
  'hepatic-veins': ['inside:liver'],
  'paraumbilical-veins': ['skin-umbilical'],
} : chest ? {
  'right-pulmonary-veins': ['inside:right-lung'],
  'left-pulmonary-veins': ['inside:left-lung'],
  'posterior-veins-of-left-ventricle': ['left-ventricle'],
} : hand ? {
  'cephalic-vein': FOREARM,
  'basilic-vein': FOREARM,
  'median-antebrachial-vein': FOREARM,
  'median-cubital-vein': FOREARM,
  'dorsal-venous-network': ['skin-back-of-hand', ...FINGERS],
  'palmar-venous-network': ['skin-palm'],
  'palmar-digital-veins': FINGERS,
} : {
  // Names that grow_twigs.py gives to pieces of the skin.
  'cephalic-vein': ['arm-outer'],
  'basilic-vein': ['arm-inner'],
}
// Deep veins run beside the artery, also with their small branches.
const beside = back ? {} : pelvis ? {
  ...Object.fromEntries(['superior-gluteal', 'inferior-gluteal', 'internal-pudendal', 'obturator', 'middle-rectal', 'lateral-sacral', 'inferior-rectal', 'iliolumbar'].map((n) => [`${n}-arteries`, `${n}-veins`])),
  'superior-vesical-arteries': 'vesical-veins',
  'inferior-vesical-arteries': 'vesical-veins',
  'superior-rectal-artery': 'superior-rectal-vein',
} : abdomen ? Object.fromEntries(
  [
    'posterior-intercostal', 'subcostal', 'lumbar', 'iliolumbar', 'inferior-epigastric', 'superficial-epigastric', 'musculophrenic', 'renal', 'suprarenal', 'splenic',
    'gastro-omental', 'short-gastric', 'pancreaticoduodenal', 'jejunal', 'ileal', 'ileocolic', 'appendicular', 'right-colic', 'middle-colic', 'left-colic', 'sigmoid', 'marginal',
  ].map((name) => {
    const [artery, vein] = ['arter', 'vein'].map((word) => PARTS.find((p) => p.id.startsWith(`${name}-${word}`)).id)
    return [artery, vein]
  }).concat([['left-gastric-artery', 'gastric-veins'], ['right-gastric-artery', 'gastric-veins']]),
) : chest ? {
  'posterior-intercostal-arteries': 'posterior-intercostal-veins',
  'subcostal-arteries': 'subcostal-veins',
  'internal-thoracic-arteries': 'internal-thoracic-veins',
  'musculophrenic-arteries': 'musculophrenic-veins',
  'superior-phrenic-arteries': 'superior-phrenic-vein',
  'anterior-interventricular-artery': 'great-cardiac-vein',
  'circumflex-artery': 'great-cardiac-vein',
  'posterior-interventricular-artery': 'middle-cardiac-vein',
  'right-coronary-artery': 'small-cardiac-vein',
} : hand ? {
  'radial-artery': 'radial-veins',
  'ulnar-artery': 'ulnar-veins',
  'anterior-interosseous-artery': 'anterior-interosseous-veins',
  'posterior-interosseous-artery': 'posterior-interosseous-veins',
  'superficial-palmar-arch': 'superficial-venous-arch',
  'deep-palmar-arch': 'deep-venous-arch',
} : {
  'lateral-thoracic-artery': 'lateral-thoracic-vein',
  'subscapular-artery': 'subscapular-vein',
  'thoracodorsal-artery': 'thoracodorsal-vein',
  'circumflex-scapular-artery': 'circumflex-scapular-vein',
  'anterior-circumflex-humeral-artery': 'anterior-circumflex-humeral-vein',
  'posterior-circumflex-humeral-artery': 'posterior-circumflex-humeral-vein',
  'suprascapular-artery': 'suprascapular-vein',
  'brachial-artery': 'brachial-veins',
}
const known = new Set([...PARTS.map((p) => p.id), 'arm-outer', 'arm-inner'])
for (const list of [arteries, nerves, veins]) {
  for (const id of [...Object.keys(list), ...Object.values(list).flat()]) {
    if (!known.has(id.replace(/^(feels|inside):/, ''))) throw new Error(`Not a part: ${id}`)
  }
}
writeFileSync(process.argv[2], JSON.stringify({ arteries, nerves, veins, beside }, null, 1))
