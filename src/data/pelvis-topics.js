// Isolate mode for the pelvis: its organs and its other topics. The fields are explained in organs.js.
// Their pages are in notes/book/pelvis-pages.js, their tours in pelvis-tours.js, their questions in pelvis-questions.js.
import { group, joint, nerve, space, vessels } from './topic-kinds.js'

const box = (parts, x, height, depth = [-100, 300]) => ({ parts, box: [x, height, depth] })
const WIDE = [-300, 300]
const RING = ['hip-bones', 'sacrum', 'coccyx']

// The lymph nodes that are new with the pelvis. The iliac nodes are in the list of the abdomen.
export const PELVIS_NODES = ['internal-iliac-nodes', 'sacral-nodes', 'pararectal-nodes', 'gluteal-nodes', 'superficial-inguinal-nodes']

const BLADDER_SUPPLY = ['superior-vesical-arteries', 'inferior-vesical-arteries', 'vesical-veins', 'internal-iliac-arteries', 'internal-iliac-veins', 'pelvic-splanchnic-nerves', 'hypogastric-plexuses']
const RECTUM_SUPPLY = ['superior-rectal-artery', 'middle-rectal-arteries', 'inferior-rectal-arteries', 'superior-rectal-vein', 'middle-rectal-veins', 'inferior-rectal-veins', 'rectal-venous-plexus']

export const PELVIS_ORGANS = [
  {
    id: 'urinary-bladder-organ',
    name: 'Urinary bladder',
    also: ['bladder', 'vesica', 'detrusor', 'trigone', 'urine'],
    regions: ['pelvis'],
    parts: ['urinary-bladder', ...BLADDER_SUPPLY],
    about: ['urinary-bladder'],
    bare: BLADDER_SUPPLY,
    around: ['ureters', 'levator-ani'],
    // The ureters and the nerve network come from high up in the abdomen.
    trim: [box(['ureters', 'hypogastric-plexuses'], WIDE, [740, 900])],
    bones: RING,
    inside: { through: ['urinary-bladder'], hide: [], words: ['See behind it', 'See the bladder'] },
    side: 'palm',
    injuries: ['bladder-rupture-inside', 'bladder-rupture-outside', 'bladder-stone', 'bladder-cancer', 'bladder-nerves-cut'],
    cases: ['case-full-bladder-kick', 'case-blood-after-pelvic-break', 'case-needle-above-pubis', 'case-painless-red-urine', 'case-overflow-bladder'],
  },
  {
    id: 'rectum-anal-canal',
    name: 'Rectum and anal canal',
    short: 'Rectum',
    also: ['back passage', 'anus', 'anal sphincter', 'hemorrhoids', 'piles', 'defecation', 'continence'],
    regions: ['pelvis'],
    parts: ['rectum', 'anal-canal', 'external-anal-sphincter', 'levator-ani', ...RECTUM_SUPPLY],
    about: ['rectum', 'anal-canal', 'external-anal-sphincter'],
    bare: RECTUM_SUPPLY,
    around: ['sigmoid-colon'],
    trim: [box(['superior-rectal-artery', 'superior-rectal-vein', 'sigmoid-colon'], WIDE, [740, 900])],
    bones: RING,
    inside: { through: ['rectum', 'anal-canal', 'external-anal-sphincter', 'levator-ani'], hide: [], words: ['See the vessels', 'See the bowel'] },
    side: 'lateral',
    injuries: ['internal-hemorrhoids', 'external-hemorrhoids', 'anal-fissure', 'anal-fistula', 'rectal-prolapse', 'rectal-cancer'],
    cases: ['case-red-on-the-paper', 'case-like-passing-glass', 'case-blue-lump', 'case-wet-hole', 'case-piles-or-worse'],
  },
  {
    id: 'pelvic-lymph-nodes',
    name: 'Lymph nodes of the pelvis and groin',
    short: 'Lymph nodes',
    also: ['lymph glands', 'lymphatic', 'inguinal nodes', 'iliac nodes', 'groin nodes'],
    regions: ['pelvis'],
    parts: PELVIS_NODES,
    around: ['common-iliac-nodes', 'external-iliac-nodes', 'common-iliac-arteries', 'external-iliac-arteries', 'internal-iliac-arteries', 'rectum', 'urinary-bladder'],
    bones: [...RING, 'vertebra-l5'],
    side: 'palm',
    injuries: [],
    cases: ['case-node-below-line', 'case-node-above-line', 'case-lump-in-groin'],
  },
]

const HIP_LIGAMENTS_OF_PELVIS = ['sacro-iliac-ligaments', 'sacrotuberous-ligaments', 'sacrospinous-ligaments', 'pubic-symphysis', 'superior-pubic-ligament', 'inferior-pubic-ligament', 'obturator-membranes', 'inguinal-ligaments']
const FLOOR = ['levator-ani', 'coccygeus', 'external-anal-sphincter']
const FLOOR_EXTRA = ['tendinous-arches-levator-ani', 'anococcygeal-ligament', 'perineal-body']
const FLOOR_NERVES = ['nerves-to-levator-ani', 'coccygeal-nerves']
const GLUTEI = ['gluteus-maximus', 'gluteus-medius', 'gluteus-minimus', 'tensor-fasciae-latae']
const GLUTEAL_NERVES = ['superior-gluteal-nerves', 'inferior-gluteal-nerves']
const ROTATORS = ['piriformis', 'obturator-internus', 'superior-gemellus', 'inferior-gemellus', 'quadratus-femoris', 'obturator-externus']
const ROTATOR_NERVES = ['nerves-to-piriformis', 'nerves-to-obturator-internus', 'nerves-to-quadratus-femoris', 'obturator-nerves']

const PLEXUS = [
  'sacral-plexus', 'sciatic-nerves', 'lumbosacral-trunks', 'superior-gluteal-nerves', 'inferior-gluteal-nerves', 'posterior-femoral-cutaneous-nerves',
  'nerves-to-piriformis', 'nerves-to-obturator-internus', 'nerves-to-quadratus-femoris', 'nerves-to-levator-ani', 'pudendal-nerves', 'coccygeal-nerves',
]
const ILIAC_BRANCHES = [
  'internal-iliac-arteries', 'superior-gluteal-arteries', 'inferior-gluteal-arteries', 'internal-pudendal-arteries', 'obturator-arteries', 'superior-vesical-arteries', 'inferior-vesical-arteries',
  'middle-rectal-arteries', 'lateral-sacral-arteries', 'iliolumbar-arteries', 'inferior-rectal-arteries',
]
const GLUTEAL_VESSELS = ['superior-gluteal-arteries', 'superior-gluteal-veins', 'superior-gluteal-nerves', 'inferior-gluteal-arteries', 'inferior-gluteal-veins', 'inferior-gluteal-nerves']
const PUDENDAL = ['pudendal-nerves', 'internal-pudendal-arteries', 'internal-pudendal-veins']
// The nerves and vessels of the buttock go far down the thigh: they are cut short in the picture.
const LONG = ['sciatic-nerves', 'posterior-femoral-cutaneous-nerves', 'inferior-gluteal-arteries', 'inferior-gluteal-veins']

export const PELVIS_TOPICS = [
  nerve({
    id: 'sacral-plexus-topic',
    name: 'Sacral plexus and sciatic nerve',
    short: 'Sacral plexus',
    also: ['sciatica', 'sciatic nerve', 'gluteal nerves', 'plexus', 'injection site'],
    regions: ['pelvis'],
    nerves: PLEXUS,
    bones: [...RING, 'femurs'],
    side: 'back',
    injuries: ['sciatic-injection-injury', 'piriformis-syndrome', 'superior-gluteal-nerve-injury', 'inferior-gluteal-nerve-injury'],
    cases: ['case-shot-in-the-buttock', 'case-pelvis-drops', 'case-cannot-get-up'],
  }),
  nerve({
    id: 'pudendal-nerve-topic',
    name: 'Pudendal nerve',
    also: ['pudendal canal', 'perineum', 'continence', 'ischial spine'],
    regions: ['pelvis'],
    nerves: ['pudendal-nerves'],
    parts: [...PUDENDAL, 'sacrospinous-ligaments', 'sacrotuberous-ligaments', 'levator-ani', 'external-anal-sphincter'],
    about: ['pudendal-nerves'],
    bones: RING,
    side: 'back',
    injuries: ['pudendal-nerve-damage'],
    cases: ['case-out-and-back-in', 'case-leaking-stool'],
  }),
  vessels({
    id: 'internal-iliac-artery',
    name: 'Internal iliac artery',
    also: ['hypogastric artery', 'gluteal arteries', 'pudendal artery', 'obturator artery', 'vesical arteries'],
    regions: ['pelvis'],
    parts: ILIAC_BRANCHES,
    about: ILIAC_BRANCHES,
    around: ['common-iliac-arteries', 'external-iliac-arteries', 'urinary-bladder', 'rectum'],
    trim: [box(['inferior-gluteal-arteries'], WIDE, [770, 1000])],
    bones: [...RING, 'vertebra-l5'],
    injuries: ['pelvic-artery-bleeding', 'internal-iliac-blocked'],
    cases: ['case-buttock-cramp'],
  }),
  space({
    id: 'sciatic-foramina',
    name: 'Sciatic foramina',
    short: 'Sciatic openings',
    also: ['greater sciatic foramen', 'lesser sciatic foramen', 'sacrospinous ligament', 'sacrotuberous ligament', 'sciatic notch'],
    regions: ['pelvis'],
    walls: ['sacrospinous-ligaments', 'sacrotuberous-ligaments'],
    contents: ['piriformis', ...GLUTEAL_VESSELS, ...PUDENDAL, 'sciatic-nerves', 'posterior-femoral-cutaneous-nerves', 'nerves-to-obturator-internus', 'nerves-to-quadratus-femoris', 'obturator-internus'],
    around: ['hip-bones', 'sacrum'],
    trim: [box([...LONG, 'nerves-to-quadratus-femoris', 'nerves-to-obturator-internus', 'pudendal-nerves'], WIDE, [765, 940])],
    side: 'back',
    injuries: ['piriformis-syndrome'],
    cases: ['case-above-the-muscle', 'case-out-and-back-in', 'case-pain-like-a-disc'],
  }),
  space({
    id: 'ischio-anal-fossa',
    name: 'Ischio-anal fossa',
    short: 'Ischio-anal fossa',
    also: ['ischiorectal fossa', 'pudendal canal', 'perianal abscess', 'anal triangle'],
    regions: ['pelvis'],
    walls: ['levator-ani', 'external-anal-sphincter', 'obturator-internus', 'gluteus-maximus', 'sacrotuberous-ligaments'],
    contents: ['pudendal-nerves', 'internal-pudendal-arteries', 'internal-pudendal-veins', 'inferior-rectal-arteries', 'inferior-rectal-veins'],
    inside: { through: ['levator-ani', 'external-anal-sphincter', 'obturator-internus', 'gluteus-maximus', 'sacrotuberous-ligaments'], hide: ['gluteus-maximus'], words: ['See the contents', 'See the walls'], start: true },
    around: ['anal-canal', 'rectum', 'hip-bones'],
    // Only the lower part of the pelvis: the fossa is small.
    trim: [box(['hip-bones', 'gluteus-maximus', 'obturator-internus'], [-90, 90], [740, 870])],
    side: 'back',
    injuries: ['ischio-anal-abscess', 'anal-fistula'],
    cases: ['case-full-beside-anus', 'case-wet-hole'],
  }),
  joint({
    id: 'bony-pelvis',
    name: 'Bony pelvis',
    also: ['pelvic girdle', 'pelvic ring', 'hip bone', 'sacrum', 'pelvic inlet', 'true pelvis', 'sacro-iliac joint', 'pubic symphysis'],
    regions: ['pelvis'],
    parts: [...RING, ...HIP_LIGAMENTS_OF_PELVIS],
    bones: ['femurs', 'vertebra-l5'],
    through: [],
    inside: { through: [], hide: HIP_LIGAMENTS_OF_PELVIS, words: ['Hide ligaments', 'Show ligaments'] },
    injuries: ['pubic-rami-fracture', 'open-book-pelvis', 'vertical-shear-pelvis', 'acetabulum-fracture'],
    cases: ['case-one-break-found', 'case-motorbike-shock', 'case-fell-on-the-tail'],
  }),
  group({
    id: 'pelvic-floor',
    name: 'Pelvic floor',
    also: ['pelvic diaphragm', 'levator ani', 'continence', 'perineum', 'pelvic floor exercises'],
    regions: ['pelvis'],
    muscles: FLOOR,
    nerves: FLOOR_NERVES,
    parts: [...FLOOR, ...FLOOR_NERVES, ...FLOOR_EXTRA],
    around: ['urinary-bladder', 'rectum', 'anal-canal'],
    bones: RING,
    side: 'palm',
    injuries: ['torn-pelvic-floor', 'rectal-prolapse', 'pudendal-nerve-damage'],
    cases: ['case-holding-on', 'case-leaking-stool'],
  }),
  group({
    id: 'gluteal-muscles',
    name: 'Gluteal muscles',
    short: 'Buttock muscles',
    also: ['buttock', 'gluteus', 'Trendelenburg', 'intramuscular injection', 'iliotibial tract'],
    regions: ['pelvis'],
    muscles: GLUTEI,
    nerves: GLUTEAL_NERVES,
    parts: [...GLUTEI, ...GLUTEAL_NERVES, 'iliotibial-tracts'],
    around: ['sciatic-nerves'],
    bones: [...RING, 'femurs'],
    side: 'back',
    injuries: ['superior-gluteal-nerve-injury', 'inferior-gluteal-nerve-injury', 'trochanteric-bursitis'],
    cases: ['case-where-to-inject', 'case-pelvis-drops', 'case-cannot-get-up'],
  }),
  group({
    id: 'hip-rotators',
    name: 'Hip rotators',
    short: 'Short hip muscles',
    also: ['lateral rotators', 'piriformis', 'gemelli', 'quadratus femoris', 'obturator'],
    regions: ['pelvis'],
    muscles: ROTATORS,
    nerves: ROTATOR_NERVES,
    trim: [box(['obturator-nerves', 'nerves-to-quadratus-femoris', 'nerves-to-obturator-internus'], WIDE, [700, 890])],
    around: ['sciatic-nerves'],
    bones: [...RING, 'femurs'],
    side: 'back',
    injuries: ['piriformis-syndrome'],
    cases: ['case-pain-like-a-disc', 'case-above-the-muscle'],
  }),
]
