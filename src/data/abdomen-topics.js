import { group, joint, nerve, space, vessels } from './topic-kinds.js'

// Isolate mode for the abdomen: its organs and its other topics. The fields are explained in organs.js.
// Their pages are in notes/book/abdomen-pages.js, their tours in abdomen-tours.js, their questions in abdomen-questions.js.
const RIBS = ['rib-5', 'rib-6', 'rib-7', 'rib-8', 'rib-9', 'rib-10', 'rib-11', 'rib-12', 'costal-cartilages', 'xiphoid']
const LUMBAR = ['vertebra-l1', 'vertebra-l2', 'vertebra-l3', 'vertebra-l4', 'vertebra-l5']
const SPINE = ['vertebra-t11', 'vertebra-t12', ...LUMBAR, 'sacrum']
const PELVIS = ['hip-bones']
const COLON = ['cecum', 'ascending-colon', 'transverse-colon', 'descending-colon', 'sigmoid-colon']
const box = (parts, x, height, depth = [-100, 300]) => ({ parts, box: [x, height, depth] })
const WIDE = [-300, 300]

export const ABDOMEN_NODES = [
  'gastric-nodes', 'gastro-omental-nodes', 'pyloric-nodes', 'pancreaticosplenic-nodes', 'pancreaticoduodenal-nodes', 'hepatic-nodes', 'celiac-nodes',
  'mesenteric-nodes', 'ileocolic-nodes', 'paracolic-nodes', 'colic-nodes', 'superior-mesenteric-nodes', 'inferior-mesenteric-nodes',
  'external-iliac-nodes', 'common-iliac-nodes', 'lumbar-nodes',
]

export const ABDOMEN_ORGANS = [
  {
    id: 'stomach',
    name: 'Stomach',
    also: ['gastric', 'belly', 'tummy', 'omentum'],
    regions: ['abdomen'],
    parts: [
      'stomach', 'lesser-omentum', 'greater-omentum', 'celiac-trunk', 'left-gastric-artery', 'common-hepatic-artery', 'hepatic-artery-proper', 'right-gastric-artery',
      'gastroduodenal-artery', 'gastro-omental-arteries', 'splenic-artery', 'short-gastric-arteries', 'gastric-veins', 'gastro-omental-veins', 'short-gastric-veins',
    ],
    bare: ['celiac-trunk', 'common-hepatic-artery', 'hepatic-artery-proper', 'gastroduodenal-artery', 'splenic-artery'],
    around: ['esophagus', 'duodenum'],
    trim: [box(['hepatic-artery-proper'], [-22, 60], [1050, 1112])],
    bones: [...RIBS, ...SPINE],
    inside: { through: ['stomach'], hide: ['greater-omentum', 'lesser-omentum'], words: ['See behind it', 'See the stomach'] },
    injuries: ['hiatal-hernia', 'gastric-ulcer', 'pyloric-stenosis'],
    cases: [],
  },
  {
    id: 'small-intestine',
    name: 'Small intestine',
    also: ['small bowel', 'gut', 'duodenum', 'jejunum', 'ileum'],
    regions: ['abdomen'],
    parts: [
      'duodenum', 'jejunum', 'ileum', 'superior-mesenteric-artery', 'pancreaticoduodenal-arteries', 'jejunal-arteries', 'ileal-arteries', 'ileocolic-artery',
      'superior-mesenteric-vein', 'pancreaticoduodenal-veins', 'jejunal-veins', 'ileal-veins', 'ileocolic-vein',
    ],
    bare: ['superior-mesenteric-artery', 'superior-mesenteric-vein', 'ileocolic-artery', 'ileocolic-vein'],
    around: COLON,
    bones: [...RIBS, ...SPINE, ...PELVIS],
    inside: { through: ['jejunum', 'ileum'], hide: [], words: ['See the vessels', 'See the intestine'] },
    injuries: ['duodenal-ulcer-bleeding', 'perforated-ulcer', 'small-bowel-obstruction', 'crohn-disease', 'intussusception', 'seat-belt-bowel', 'duodenum-rupture', 'mesenteric-ischemia'],
    cases: ['case-pain-without-signs', 'case-black-stool', 'case-afraid-to-eat'],
  },
  {
    id: 'large-intestine',
    name: 'Large intestine and appendix',
    short: 'Colon',
    also: ['colon', 'large bowel', 'cecum', 'caecum'],
    regions: ['abdomen'],
    parts: [
      'cecum', 'appendix', 'ascending-colon', 'transverse-colon', 'descending-colon', 'sigmoid-colon', 'taeniae-coli',
      'superior-mesenteric-artery', 'ileocolic-artery', 'appendicular-artery', 'right-colic-artery', 'middle-colic-artery', 'inferior-mesenteric-artery', 'left-colic-artery',
      'sigmoid-arteries', 'superior-rectal-artery', 'marginal-artery', 'superior-mesenteric-vein', 'ileocolic-vein', 'appendicular-vein', 'right-colic-vein', 'middle-colic-vein',
      'inferior-mesenteric-vein', 'left-colic-vein', 'sigmoid-veins', 'superior-rectal-vein', 'marginal-vein',
    ],
    bare: ['superior-mesenteric-artery', 'superior-mesenteric-vein', 'inferior-mesenteric-vein'],
    bones: [...RIBS, ...SPINE, ...PELVIS],
    injuries: ['appendicitis', 'diverticulitis', 'sigmoid-volvulus', 'colon-cancer', 'ischemic-colitis'],
    cases: ['case-closed-but-fine', 'case-leg-pulled-back'],
  },
  {
    id: 'liver',
    name: 'Liver',
    also: ['hepatic'],
    regions: ['abdomen'],
    parts: ['liver', 'portal-vein', 'hepatic-artery-proper', 'hepatic-veins', 'inferior-vena-cava'],
    bare: ['inferior-vena-cava'],
    around: ['gallbladder'],
    trim: [box(['inferior-vena-cava'], WIDE, [1050, 1200])],
    bones: [...RIBS, ...SPINE],
    inside: { through: ['liver'], hide: [] },
    injuries: ['liver-tear', 'cirrhosis', 'hepatic-veins-blocked'],
    cases: ['case-vomits-blood'],
  },
  {
    id: 'gallbladder',
    name: 'Gallbladder and bile ducts',
    also: ['biliary', 'gall bladder', 'bile', 'gallstones'],
    regions: ['abdomen'],
    parts: ['gallbladder', 'bile-ducts'],
    around: ['liver', 'duodenum', 'pancreas'],
    bones: [...RIBS, ...SPINE],
    injuries: ['cholecystitis', 'bile-duct-stone'],
    cases: ['case-triangle', 'case-stone-in-the-bowel'],
  },
  {
    id: 'pancreas',
    name: 'Pancreas',
    also: ['pancreatic', 'insulin', 'islets'],
    regions: ['abdomen'],
    parts: ['pancreas', 'pancreatic-ducts', 'splenic-artery', 'gastroduodenal-artery', 'pancreaticoduodenal-arteries', 'superior-mesenteric-artery', 'splenic-vein', 'pancreaticoduodenal-veins', 'superior-mesenteric-vein'],
    bare: ['superior-mesenteric-artery', 'superior-mesenteric-vein', 'gastroduodenal-artery'],
    around: ['duodenum', 'spleen', 'bile-ducts'],
    trim: [box(['superior-mesenteric-artery', 'superior-mesenteric-vein'], WIDE, [1005, 1200])],
    bones: [...RIBS, ...SPINE],
    inside: { through: ['pancreas'], hide: [], words: ['See the ducts', 'See the gland'] },
    injuries: ['gallstone-pancreatitis', 'pancreatic-cancer', 'pancreas-rupture'],
    cases: [],
  },
  {
    id: 'spleen',
    name: 'Spleen',
    also: ['splenic'],
    regions: ['abdomen'],
    parts: ['spleen', 'splenic-artery', 'splenic-vein', 'short-gastric-arteries', 'short-gastric-veins'],
    around: ['stomach', 'pancreas', 'kidneys'],
    trim: [box(['kidneys'], [0, 300], [900, 1300])],
    bones: [...RIBS, ...SPINE],
    injuries: ['spleen-rupture'],
    cases: ['case-kick-low-ribs'],
  },
  {
    id: 'kidneys',
    name: 'Kidneys and ureters',
    also: ['renal', 'kidney', 'ureter', 'urinary'],
    regions: ['abdomen'],
    parts: ['kidneys', 'ureters', 'renal-arteries', 'renal-veins', 'abdominal-aorta', 'inferior-vena-cava'],
    bare: ['abdominal-aorta', 'inferior-vena-cava'],
    around: ['suprarenal-glands'],
    trim: [box(['abdominal-aorta', 'inferior-vena-cava'], WIDE, [1000, 1130])],
    bones: [...RIBS, ...SPINE, ...PELVIS],
    injuries: ['ureter-stone', 'kidney-tear', 'renal-infarct', 'renal-artery-stenosis', 'nutcracker-syndrome'],
    cases: ['case-joined-kidneys', 'case-new-kidney', 'case-pressure-at-25', 'case-red-urine'],
  },
  {
    id: 'adrenal-glands',
    name: 'Adrenal glands',
    also: ['suprarenal glands', 'adrenals'],
    regions: ['abdomen'],
    parts: ['suprarenal-glands', 'suprarenal-arteries', 'suprarenal-veins', 'inferior-phrenic-arteries', 'renal-arteries', 'renal-veins', 'abdominal-aorta', 'inferior-vena-cava'],
    bare: ['inferior-phrenic-arteries', 'renal-arteries', 'renal-veins', 'abdominal-aorta', 'inferior-vena-cava'],
    around: ['kidneys'],
    trim: [
      box(['abdominal-aorta', 'inferior-vena-cava'], WIDE, [1025, 1130]),
      box(['inferior-phrenic-arteries'], [-60, 60], [1040, 1145]),
    ],
    bones: [...RIBS, ...SPINE],
    injuries: [],
    cases: [],
  },
  {
    id: 'abdominal-lymph-nodes',
    name: 'Lymph nodes of the abdomen',
    short: 'Lymph nodes',
    also: ['lymph glands', 'lymphatic', 'lymph', 'para-aortic nodes'],
    regions: ['abdomen'],
    parts: [...ABDOMEN_NODES, 'thoracic-duct'],
    bare: ['thoracic-duct'],
    around: [
      'abdominal-aorta', 'celiac-trunk', 'superior-mesenteric-artery', 'inferior-mesenteric-artery', 'common-iliac-arteries', 'external-iliac-arteries', 'inferior-vena-cava',
      'stomach', ...COLON,
    ],
    trim: [box(['inferior-vena-cava'], WIDE, [900, 1130])],
    bones: [...RIBS, ...SPINE, ...PELVIS],
    injuries: [],
    cases: [],
  },
]

const FLAT = ['external-oblique', 'internal-oblique', 'transversus-abdominis']
const PLEXUS = ['iliohypogastric-nerves', 'ilio-inguinal-nerves', 'genitofemoral-nerves', 'lateral-femoral-cutaneous-nerves', 'femoral-nerves', 'obturator-nerves', 'lumbosacral-trunks']
const LONG_LIGAMENTS = [
  'anterior-longitudinal-ligament', 'posterior-longitudinal-ligament', 'ligamenta-flava', 'interspinous-ligaments', 'supraspinous-ligament', 'intertransverse-ligaments', 'iliolumbar-ligaments',
]
const GROIN = [[0, 135], [790, 905], [-100, 300]]
const PORTAL_ENDS = [
  'gastric-veins', 'short-gastric-veins', 'gastro-omental-veins', 'pancreaticoduodenal-veins', 'jejunal-veins', 'ileal-veins', 'ileocolic-vein', 'right-colic-vein', 'middle-colic-vein',
  'left-colic-vein', 'sigmoid-veins', 'superior-rectal-vein', 'paraumbilical-veins',
]

export const ABDOMEN_TOPICS = [
  group({
    id: 'abdominal-wall',
    name: 'Muscles of the abdominal wall',
    short: 'Abdominal wall',
    also: ['abdominal muscles', 'abs', 'six-pack', 'rectus sheath', 'anterolateral abdominal wall'],
    regions: ['abdomen'],
    muscles: ['external-oblique', 'internal-oblique', 'transversus-abdominis', 'rectus-abdominis', 'pyramidalis', 'linea-alba'],
    nerves: ['intercostal-nerves', 'subcostal-nerves', 'iliohypogastric-nerves', 'ilio-inguinal-nerves'],
    bones: [...RIBS, ...SPINE, ...PELVIS],
    side: 'palm',
    injuries: ['rectus-sheath-hematoma', 'umbilical-hernia', 'epigastric-hernia', 'iliohypogastric-nerve-cut'],
  }),
  group({
    id: 'posterior-wall',
    name: 'Posterior abdominal wall',
    also: ['iliopsoas', 'psoas', 'muscles behind the organs'],
    regions: ['abdomen'],
    muscles: ['psoas-major', 'iliacus', 'quadratus-lumborum', 'diaphragm'],
    nerves: ['subcostal-nerves', ...PLEXUS],
    trim: [box(['subcostal-nerves', 'iliohypogastric-nerves', 'ilio-inguinal-nerves'], [-100, 100], [900, 1110])],
    bones: [...RIBS, ...SPINE, ...PELVIS],
    side: 'palm',
    injuries: ['psoas-abscess', 'femoral-nerve-hematoma'],
    cases: ['case-weak-knee'],
  }),
  nerve({
    id: 'lumbar-plexus',
    name: 'Lumbar plexus',
    also: ['nerves of the lower abdomen', 'femoral nerve', 'obturator nerve', 'plexus'],
    regions: ['abdomen'],
    nerves: PLEXUS,
    around: ['psoas-major'],
    bones: [...SPINE, ...PELVIS],
    // Only the sides of the wall: its front would hide the plexus.
    trim: [box(['internal-oblique', 'transversus-abdominis'], WIDE, [700, 1300], [-100, 135])],
    injuries: ['femoral-nerve-hematoma', 'obturator-nerve-injury', 'meralgia-paresthetica', 'iliohypogastric-nerve-cut'],
  }),
  joint({
    id: 'lumbar-spine',
    name: 'Lumbar spine',
    also: ['lower back', 'lumbar vertebrae', 'lumbar discs', 'lumbosacral joint'],
    regions: ['abdomen'],
    parts: [...LUMBAR, 'sacrum', 'intervertebral-discs', ...LONG_LIGAMENTS],
    // The disc above T12 would float in the air.
    trim: [box(['intervertebral-discs'], WIDE, [800, 1088])],
    bones: ['vertebra-t11', 'vertebra-t12', ...PELVIS],
    through: [],
    inside: { through: [], hide: LONG_LIGAMENTS, words: ['Hide ligaments', 'Show ligaments'] },
    side: 'lateral',
    injuries: ['disc-l3-l4', 'disc-l4-l5', 'disc-l5-s1', 'lumbar-stenosis', 'lumbar-burst-fracture', 'spondylolysis', 'spondylolisthesis', 'facet-arthrosis', 'cauda-equina-syndrome'],
    cases: ['case-big-toe-weak', 'case-where-to-put-needle', 'case-shopping-cart'],
  }),
  space({
    id: 'inguinal-canal',
    name: 'Inguinal canal',
    short: 'Canal in the groin',
    also: ['groin', 'inguinal hernia', 'deep ring', 'superficial ring', 'Hesselbach triangle', 'inguinal triangle'],
    regions: ['abdomen'],
    walls: ['external-oblique', 'internal-oblique', 'transversus-abdominis', 'transversalis-fascia', 'inguinal-ligaments', 'rectus-abdominis'],
    contents: ['ilio-inguinal-nerves', 'inferior-epigastric-arteries', 'inferior-epigastric-veins', 'external-iliac-arteries', 'external-iliac-veins'],
    bones: PELVIS,
    trim: [
      {
        parts: [
          ...FLAT, 'transversalis-fascia', 'inguinal-ligaments', 'rectus-abdominis', 'ilio-inguinal-nerves', 'inferior-epigastric-arteries', 'inferior-epigastric-veins',
          'external-iliac-arteries', 'external-iliac-veins', 'hip-bones',
        ],
        box: GROIN,
      },
    ],
    injuries: ['indirect-inguinal-hernia', 'direct-inguinal-hernia', 'femoral-hernia'],
    cases: ['case-cough-lump', 'case-lump-below-fold'],
  }),
  vessels({
    id: 'abdominal-aorta',
    name: 'Abdominal aorta and its branches',
    short: 'In the abdomen',
    also: ['aorta', 'celiac trunk', 'mesenteric arteries', 'iliac arteries', 'blood supply of the abdomen'],
    regions: ['abdomen'],
    parts: [
      'abdominal-aorta', 'inferior-phrenic-arteries', 'celiac-trunk', 'left-gastric-artery', 'splenic-artery', 'common-hepatic-artery', 'hepatic-artery-proper', 'gastroduodenal-artery',
      'pancreaticoduodenal-arteries', 'suprarenal-arteries', 'superior-mesenteric-artery', 'middle-colic-artery', 'right-colic-artery', 'ileocolic-artery', 'renal-arteries', 'lumbar-arteries',
      'inferior-mesenteric-artery', 'left-colic-artery', 'sigmoid-arteries', 'superior-rectal-artery', 'marginal-artery', 'median-sacral-artery', 'common-iliac-arteries', 'internal-iliac-arteries',
      'iliolumbar-arteries', 'external-iliac-arteries', 'deep-circumflex-iliac-arteries', 'inferior-epigastric-arteries',
    ],
    bones: [...RIBS, ...SPINE, ...PELVIS],
    around: ['kidneys'],
    injuries: ['abdominal-aortic-aneurysm', 'aortoiliac-occlusion', 'mesenteric-ischemia', 'ischemic-colitis', 'renal-artery-stenosis'],
  }),
  vessels({
    id: 'portal-system',
    name: 'Portal vein and its connections',
    short: 'Portal system',
    also: ['hepatic portal vein', 'portosystemic', 'portocaval anastomoses', 'portal hypertension', 'varices'],
    regions: ['abdomen'],
    parts: ['portal-vein', 'splenic-vein', 'superior-mesenteric-vein', 'inferior-mesenteric-vein', ...PORTAL_ENDS, 'hepatic-veins', 'inferior-vena-cava'],
    around: ['liver', 'spleen'],
    trim: [box(['inferior-vena-cava'], WIDE, [1050, 1200])],
    bones: [...RIBS, ...SPINE, ...PELVIS],
    injuries: ['cirrhosis', 'hepatic-veins-blocked'],
  }),
]
