// What connects to what in the abdomen. relations.js adds these to its own lists, which explain the form.
// From Moore chapter 5 and Gray's chapter 4. The notes of the parts give the pages.

const L = (from, last = from) => Array.from({ length: last - from + 1 }, (_, i) => `vertebra-l${from + i}`)
const T = (from, last = from) => Array.from({ length: last - from + 1 }, (_, i) => `vertebra-t${from + i}`)
const ribs = (from, last = from) => Array.from({ length: last - from + 1 }, (_, i) => `rib-${from + i}`)
const same = (value, ids) => Object.fromEntries(ids.map((id) => [id, value]))
const only = (words, ids) => ids.map((id) => [id, words])

export const ORIGIN = {
  'external-oblique': ribs(5, 12),
  'internal-oblique': [['hip-bones', 'iliac crest'], 'inguinal-ligaments'],
  'transversus-abdominis': ['costal-cartilages', ['hip-bones', 'iliac crest'], 'inguinal-ligaments'],
  'rectus-abdominis': [['hip-bones', 'pubic symphysis and pubic crest']],
  pyramidalis: [['hip-bones', 'front of the pubis']],
  'psoas-major': [...T(12), ...L(1, 5), 'intervertebral-discs'],
  iliacus: [['hip-bones', 'iliac fossa'], ['sacrum', 'its ala']],
  'quadratus-lumborum': ribs(12),
  'linea-alba': ['xiphoid'],
  diaphragm: L(1, 3),
  'latissimus-dorsi': [['hip-bones', 'iliac crest']],
}

export const INSERTION = {
  'external-oblique': ['linea-alba', ['hip-bones', 'iliac crest and pubic tubercle']],
  'internal-oblique': [...ribs(10, 12), 'linea-alba', ['hip-bones', 'pecten pubis']],
  'transversus-abdominis': ['linea-alba', ['hip-bones', 'pubic crest and pecten pubis']],
  'rectus-abdominis': ['xiphoid', ['costal-cartilages', 'the fifth to seventh']],
  pyramidalis: ['linea-alba'],
  'quadratus-lumborum': ['iliolumbar-ligaments', ['hip-bones', 'iliac crest']],
  'linea-alba': [['hip-bones', 'pubic symphysis']],
}

export const ATTACHES_TO = {
  'inguinal-ligaments': [['hip-bones', 'anterior superior iliac spine and pubic tubercle'], ['external-oblique', 'it is the lower edge of its aponeurosis']],
  'transversalis-fascia': [['transversus-abdominis', 'lines its deep surface'], ['hip-bones', 'iliac crest'], 'inguinal-ligaments'],
  'iliolumbar-ligaments': [...L(5), ['hip-bones', 'iliac crest']],
  'intervertebral-discs': [...L(1, 5), 'sacrum'],
  'anterior-longitudinal-ligament': [...L(1, 5), 'sacrum'],
  'posterior-longitudinal-ligament': [...L(1, 5), 'sacrum'],
  'ligamenta-flava': L(1, 5),
  'interspinous-ligaments': L(1, 5),
  'supraspinous-ligament': L(1, 5),
  'intertransverse-ligaments': L(1, 5),
}

export const MEETS = {
  ...Object.fromEntries([1, 2, 3, 4].map((n) => [`vertebra-l${n}`, L(n + 1)])),
  'vertebra-t12': L(1),
  'vertebra-l5': ['sacrum'],
  sacrum: ['hip-bones'],
}

const WALL = [['intercostal-nerves', 'T7 to T11'], 'subcostal-nerves']
export const NERVE_SUPPLY = {
  'external-oblique': WALL,
  'internal-oblique': [...WALL, 'iliohypogastric-nerves', 'ilio-inguinal-nerves'],
  'transversus-abdominis': [...WALL, 'iliohypogastric-nerves', 'ilio-inguinal-nerves'],
  'rectus-abdominis': WALL,
  pyramidalis: ['subcostal-nerves'],
  iliacus: ['femoral-nerves'],
  'quadratus-lumborum': ['subcostal-nerves'],
}

export const BLOOD_SUPPLY = {
  'external-oblique': ['posterior-intercostal-arteries', 'subcostal-arteries', 'deep-circumflex-iliac-arteries'],
  'internal-oblique': ['posterior-intercostal-arteries', 'subcostal-arteries', 'musculophrenic-arteries', 'deep-circumflex-iliac-arteries'],
  'transversus-abdominis': ['posterior-intercostal-arteries', 'subcostal-arteries', 'musculophrenic-arteries', 'deep-circumflex-iliac-arteries', 'inferior-epigastric-arteries'],
  'rectus-abdominis': [['superior-epigastric-arteries', 'its upper part'], ['inferior-epigastric-arteries', 'its lower part']],
  pyramidalis: ['inferior-epigastric-arteries'],
  'linea-alba': ['superior-epigastric-arteries', 'inferior-epigastric-arteries'],
  'psoas-major': [['iliolumbar-arteries', 'by the lumbar branch'], 'lumbar-arteries'],
  iliacus: [['iliolumbar-arteries', 'by the iliac branch'], 'deep-circumflex-iliac-arteries'],
  'quadratus-lumborum': [['iliolumbar-arteries', 'by the lumbar branch'], 'lumbar-arteries'],
}

export const NERVE_PARENT = {
  'splanchnic-nerves': ['sympathetic-trunks'],
}

export const ARTERY_PARENT = {
  'abdominal-aorta': [['thoracic-aorta', 'it goes on under a new name']],
  ...same(['abdominal-aorta'], ['celiac-trunk', 'superior-mesenteric-artery', 'inferior-mesenteric-artery', 'renal-arteries', 'lumbar-arteries', 'median-sacral-artery', 'common-iliac-arteries']),
  'inferior-phrenic-arteries': [['abdominal-aorta', 'or from the celiac trunk']],
  'suprarenal-arteries': [['abdominal-aorta', 'the middle ones'], ['inferior-phrenic-arteries', 'the superior ones'], ['renal-arteries', 'the inferior ones']],
  ...same(['celiac-trunk'], ['left-gastric-artery', 'splenic-artery', 'common-hepatic-artery']),
  'hepatic-artery-proper': ['common-hepatic-artery'],
  'gastroduodenal-artery': ['common-hepatic-artery'],
  'right-gastric-artery': [['hepatic-artery-proper', 'the origin varies']],
  'gastro-omental-arteries': [['gastroduodenal-artery', 'the right one'], ['splenic-artery', 'the left one']],
  'short-gastric-arteries': ['splenic-artery'],
  'pancreaticoduodenal-arteries': [['gastroduodenal-artery', 'the superior ones'], ['superior-mesenteric-artery', 'the inferior ones']],
  ...same(['superior-mesenteric-artery'], ['jejunal-arteries', 'ileal-arteries', 'ileocolic-artery', 'right-colic-artery', 'middle-colic-artery']),
  'appendicular-artery': ['ileocolic-artery'],
  'left-colic-artery': ['inferior-mesenteric-artery'],
  'sigmoid-arteries': ['inferior-mesenteric-artery'],
  'superior-rectal-artery': [['inferior-mesenteric-artery', 'its last branch']],
  'marginal-artery': only('joins it', ['ileocolic-artery', 'right-colic-artery', 'middle-colic-artery', 'left-colic-artery', 'sigmoid-arteries']),
  'external-iliac-arteries': ['common-iliac-arteries'],
  'internal-iliac-arteries': ['common-iliac-arteries'],
  'iliolumbar-arteries': ['internal-iliac-arteries'],
  'inferior-epigastric-arteries': ['external-iliac-arteries'],
  'deep-circumflex-iliac-arteries': ['external-iliac-arteries'],
  'superficial-epigastric-arteries': [['external-iliac-arteries', 'by the femoral artery']],
}

export const RUNS_WITH = {
  'inferior-epigastric-veins': ['inferior-epigastric-arteries'],
  'superficial-epigastric-veins': ['superficial-epigastric-arteries'],
  'lumbar-veins': ['lumbar-arteries'],
  'iliolumbar-veins': ['iliolumbar-arteries'],
  'renal-veins': [['renal-arteries', 'the veins lie in front']],
  'common-iliac-veins': ['common-iliac-arteries'],
  'external-iliac-veins': ['external-iliac-arteries'],
  'internal-iliac-veins': ['internal-iliac-arteries'],
  'portal-vein': [['hepatic-artery-proper', 'in front of it'], ['bile-ducts', 'in front of it']],
  'splenic-vein': [['splenic-artery', 'above it']],
  'superior-mesenteric-vein': [['superior-mesenteric-artery', 'on its left']],
  'gastric-veins': ['left-gastric-artery', 'right-gastric-artery'],
  'gastro-omental-veins': ['gastro-omental-arteries'],
  'short-gastric-veins': ['short-gastric-arteries'],
  'pancreaticoduodenal-veins': ['pancreaticoduodenal-arteries'],
  'jejunal-veins': ['jejunal-arteries'],
  'ileal-veins': ['ileal-arteries'],
  'ileocolic-vein': ['ileocolic-artery'],
  'appendicular-vein': ['appendicular-artery'],
  'right-colic-vein': ['right-colic-artery'],
  'middle-colic-vein': ['middle-colic-artery'],
  'left-colic-vein': ['left-colic-artery'],
  'sigmoid-veins': ['sigmoid-arteries'],
  'superior-rectal-vein': ['superior-rectal-artery'],
  'marginal-vein': ['marginal-artery'],
  'subcostal-nerves': ['subcostal-arteries', 'subcostal-veins'],
}

export const DRAINS_INTO = {
  'common-iliac-veins': ['inferior-vena-cava'],
  'external-iliac-veins': ['common-iliac-veins'],
  'internal-iliac-veins': ['common-iliac-veins'],
  'iliolumbar-veins': ['common-iliac-veins'],
  'renal-veins': ['inferior-vena-cava'],
  'hepatic-veins': ['inferior-vena-cava'],
  'suprarenal-veins': [['inferior-vena-cava', 'the right one'], ['renal-veins', 'the left one']],
  'lumbar-veins': [['inferior-vena-cava', 'the third and fourth'], ['ascending-lumbar-veins', 'the first and second'], ['iliolumbar-veins', 'the fifth']],
  'ascending-lumbar-veins': [['azygos-vein', 'the right one'], ['hemi-azygos-vein', 'the left one']],
  'inferior-epigastric-veins': ['external-iliac-veins'],
  'superficial-epigastric-veins': [['external-iliac-veins', 'by the femoral vein']],
  'splenic-vein': ['portal-vein'],
  'superior-mesenteric-vein': ['portal-vein'],
  'inferior-mesenteric-vein': [['splenic-vein', 'usually'], ['superior-mesenteric-vein', 'in some people']],
  'gastric-veins': ['portal-vein'],
  'short-gastric-veins': ['splenic-vein'],
  'gastro-omental-veins': [['superior-mesenteric-vein', 'the right one'], ['splenic-vein', 'the left one']],
  'pancreaticoduodenal-veins': ['superior-mesenteric-vein', ['portal-vein', 'the posterior superior one']],
  ...same(['superior-mesenteric-vein'], ['jejunal-veins', 'ileal-veins', 'ileocolic-vein', 'right-colic-vein', 'middle-colic-vein']),
  'appendicular-vein': ['ileocolic-vein'],
  'left-colic-vein': ['inferior-mesenteric-vein'],
  'sigmoid-veins': ['inferior-mesenteric-vein'],
  'superior-rectal-vein': [['inferior-mesenteric-vein', 'it goes on under a new name']],
  'marginal-vein': ['ileocolic-vein', 'right-colic-vein', 'middle-colic-vein', 'left-colic-vein', 'sigmoid-veins'],
  'paraumbilical-veins': ['portal-vein'],
}

export const SENDS_BLOOD = {
  'portal-vein': ['liver'],
  liver: ['hepatic-veins'],
}

// Which way the food goes, then the bile, then the urine.
export const PASSES_ON = {
  esophagus: ['stomach'],
  stomach: ['duodenum'],
  duodenum: ['jejunum'],
  jejunum: ['ileum'],
  ileum: ['cecum'],
  appendix: ['cecum'],
  cecum: ['ascending-colon'],
  'ascending-colon': ['transverse-colon'],
  'transverse-colon': ['descending-colon'],
  'descending-colon': ['sigmoid-colon'],
  liver: [['bile-ducts', 'bile']],
  'bile-ducts': [['gallbladder', 'bile, to be stored'], ['duodenum', 'bile']],
  pancreas: [['pancreatic-ducts', 'pancreatic juice']],
  'pancreatic-ducts': [['duodenum', 'pancreatic juice']],
  kidneys: [['ureters', 'urine']],
}

export const LIES_OVER = {
  'skin-umbilical': ['rectus-abdominis', 'linea-alba', ['paraumbilical-veins', 'around the umbilicus']],
  'skin-pubic': ['rectus-abdominis', 'pyramidalis', ['superficial-epigastric-arteries', 'just under the skin']],
  'skin-flank': ['external-oblique', ['latissimus-dorsi', 'at the back']],
  'skin-groin': ['external-oblique', 'inguinal-ligaments', ['superficial-epigastric-arteries', 'just under the skin']],
  'skin-lower-back': [...L(1, 5), 'latissimus-dorsi', ['quadratus-lumborum', 'deep, beside the vertebrae']],
}

export const ORGAN_BLOOD = {
  esophagus: [['left-gastric-artery', 'its abdominal part'], ['inferior-phrenic-arteries', 'its abdominal part']],
  stomach: [['left-gastric-artery', 'lesser curvature'], ['right-gastric-artery', 'lesser curvature'], ['gastro-omental-arteries', 'greater curvature'], ['short-gastric-arteries', 'fundus']],
  duodenum: ['pancreaticoduodenal-arteries', ['gastroduodenal-artery', 'its first part']],
  jejunum: ['jejunal-arteries'],
  ileum: ['ileal-arteries', ['ileocolic-artery', 'its last part']],
  cecum: ['ileocolic-artery'],
  appendix: ['appendicular-artery'],
  'ascending-colon': ['ileocolic-artery', 'right-colic-artery'],
  'transverse-colon': [['middle-colic-artery', 'mainly'], 'right-colic-artery', 'left-colic-artery', 'marginal-artery'],
  'descending-colon': ['left-colic-artery', 'sigmoid-arteries', 'marginal-artery'],
  'sigmoid-colon': ['sigmoid-arteries', 'left-colic-artery'],
  liver: [['hepatic-artery-proper', 'a fifth to a quarter of its blood'], ['portal-vein', 'the rest']],
  gallbladder: [['hepatic-artery-proper', 'by the cystic artery, usually from its right branch']],
  'bile-ducts': [['hepatic-artery-proper', 'the middle, by its right branch'], ['pancreaticoduodenal-arteries', 'the lowest part'], ['gastroduodenal-artery', 'the lowest part']],
  pancreas: [['splenic-artery', 'body and tail'], ['pancreaticoduodenal-arteries', 'head']],
  spleen: ['splenic-artery'],
  kidneys: ['renal-arteries'],
  ureters: [['renal-arteries', 'the upper end'], 'abdominal-aorta', 'common-iliac-arteries', ['internal-iliac-arteries', 'the part in the pelvis']],
  'suprarenal-glands': ['suprarenal-arteries'],
  'greater-omentum': ['gastro-omental-arteries'],
}

const FOREGUT = [['celiac-ganglia', 'by the plexus around its arteries'], ['vagus-nerves', 'parasympathetic'], ['splanchnic-nerves', 'sympathetic, by the celiac plexus']]
const MIDGUT = [['vagus-nerves', 'parasympathetic'], ['splanchnic-nerves', 'sympathetic, by the superior mesenteric plexus']]
const HINDGUT = [['sympathetic-trunks', 'by lumbar splanchnic nerves']]
export const ORGAN_NERVES = {
  ...same(FOREGUT, ['stomach', 'duodenum', 'liver', 'gallbladder', 'bile-ducts', 'pancreas']),
  spleen: [['celiac-ganglia', 'by the plexus along the splenic artery']],
  ...same(MIDGUT, ['jejunum', 'ileum', 'cecum', 'appendix', 'ascending-colon', 'transverse-colon']),
  'descending-colon': HINDGUT,
  'sigmoid-colon': HINDGUT,
  kidneys: [['splanchnic-nerves', 'by the renal plexus']],
  ureters: [['splanchnic-nerves', 'by the renal plexus'], ['sympathetic-trunks', 'by the plexus of the aorta']],
  'suprarenal-glands': [['splanchnic-nerves', 'they go straight to the medulla'], ['celiac-ganglia', 'they only pass through']],
}

// Again a list of its own: see FEELS in chest-relations.js.
export const FEELS = {
  'intercostal-nerves': [['skin-umbilical', 'T9 to T11'], ['skin-flank', 'their lateral branches']],
  'subcostal-nerves': [['skin-pubic', 'the upper part'], ['skin-flank', 'the lower part'], ['skin-groin', 'the upper part']],
  'iliohypogastric-nerves': ['skin-pubic', ['skin-groin', 'the upper part'], ['skin-flank', 'just above the iliac crest']],
  'ilio-inguinal-nerves': [['skin-groin', 'the lower part']],
}

export const SENDS_LYMPH = {
  stomach: [['gastric-nodes', 'the upper two thirds'], ['pancreaticosplenic-nodes', 'the fundus and the upper body'], ['pyloric-nodes', 'the lower part, on the right'], ['gastro-omental-nodes', 'the greater curvature']],
  duodenum: [['pancreaticoduodenal-nodes', 'from its front'], ['pyloric-nodes', 'from its front'], ['superior-mesenteric-nodes', 'from its back']],
  jejunum: ['mesenteric-nodes'],
  ileum: ['mesenteric-nodes', ['ileocolic-nodes', 'its last part']],
  cecum: ['ileocolic-nodes'],
  appendix: ['ileocolic-nodes'],
  'ascending-colon': ['paracolic-nodes', 'colic-nodes'],
  'transverse-colon': ['paracolic-nodes', 'colic-nodes'],
  'descending-colon': ['paracolic-nodes', 'colic-nodes'],
  'sigmoid-colon': ['paracolic-nodes', 'colic-nodes'],
  liver: ['hepatic-nodes', ['posterior-mediastinal-nodes', 'from its back and the bare area']],
  gallbladder: ['hepatic-nodes'],
  'bile-ducts': ['hepatic-nodes'],
  pancreas: [['pancreaticosplenic-nodes', 'most of it'], 'pyloric-nodes'],
  spleen: ['pancreaticosplenic-nodes'],
  kidneys: ['lumbar-nodes'],
  ureters: [['lumbar-nodes', 'the upper part'], ['common-iliac-nodes', 'the middle part'], ['external-iliac-nodes', 'the lower part']],
  'suprarenal-glands': ['lumbar-nodes'],
  'gastric-nodes': ['celiac-nodes'],
  'gastro-omental-nodes': [['pyloric-nodes', 'the right ones'], ['pancreaticosplenic-nodes', 'the left ones']],
  'pyloric-nodes': ['celiac-nodes'],
  'pancreaticosplenic-nodes': ['celiac-nodes'],
  'pancreaticoduodenal-nodes': ['celiac-nodes', 'pyloric-nodes'],
  'hepatic-nodes': ['celiac-nodes'],
  'mesenteric-nodes': ['superior-mesenteric-nodes'],
  'ileocolic-nodes': ['superior-mesenteric-nodes'],
  'paracolic-nodes': ['colic-nodes'],
  'colic-nodes': [['superior-mesenteric-nodes', 'the right and middle ones'], ['inferior-mesenteric-nodes', 'the left ones']],
  'inferior-mesenteric-nodes': ['superior-mesenteric-nodes'],
  'superior-mesenteric-nodes': ['celiac-nodes'],
  'celiac-nodes': [['thoracic-duct', 'by the intestinal trunk']],
  'external-iliac-nodes': ['common-iliac-nodes'],
  'common-iliac-nodes': ['lumbar-nodes'],
  'lumbar-nodes': [['thoracic-duct', 'by the lumbar trunks']],
}

export const NEXT_TO = {
  'linea-alba': [['transversus-abdominis', 'its aponeurosis ends in it'], ['rectus-abdominis', 'on both sides of it']],
  'inguinal-ligaments': [['ilio-inguinal-nerves', 'in the canal above it'], ['femoral-nerves', 'passes under it'], ['external-iliac-arteries', 'become the femoral artery under it'], ['lateral-femoral-cutaneous-nerves', 'under its lateral end'], ['psoas-major', 'passes under it']],
  'transversalis-fascia': [['inferior-epigastric-arteries', 'behind it, beside the deep inguinal ring'], ['rectus-abdominis', 'in front of it, below the arcuate line']],
  'transversus-abdominis': [['internal-oblique', 'the nerves run between the two']],
  'rectus-abdominis': [['transversus-abdominis', 'its aponeurosis helps to form the sheath']],
  stomach: [['spleen', 'behind it on the left'], ['pancreas', 'behind it'], ['liver', 'in front of it'], ['diaphragm', 'above it'], ['transverse-colon', 'below it'], ['greater-omentum', 'hangs from its greater curvature'], ['lesser-omentum', 'joins its lesser curvature to the liver']],
  duodenum: [['pancreas', 'its head lies in the curve'], ['gallbladder', 'in front of the first part'], ['gastroduodenal-artery', 'behind the first part'], ['portal-vein', 'behind the first part'], ['superior-mesenteric-artery', 'crosses the third part'], ['kidneys', 'the right one, behind the second part'], ['inferior-vena-cava', 'behind it']],
  jejunum: [['greater-omentum', 'in front of it']],
  ileum: [['greater-omentum', 'in front of it']],
  cecum: [['iliacus', 'behind it'], ['psoas-major', 'behind it'], ['taeniae-coli', 'on its wall']],
  appendix: [['psoas-major', 'behind it'], ['taeniae-coli', 'they meet at its base']],
  'taeniae-coli': ['ascending-colon', 'transverse-colon', 'descending-colon', 'sigmoid-colon'],
  'ascending-colon': [['quadratus-lumborum', 'behind it'], ['liver', 'above the right colic flexure'], ['kidneys', 'the right one, behind the flexure']],
  'transverse-colon': [['greater-omentum', 'grown together with it'], ['liver', 'above it'], ['gallbladder', 'touches it']],
  'descending-colon': [['kidneys', 'the left one, behind it'], ['spleen', 'above the left colic flexure'], ['quadratus-lumborum', 'behind it']],
  'sigmoid-colon': [['ureters', 'the left one, behind its mesentery'], ['external-iliac-arteries', 'the left one, behind it']],
  liver: [['diaphragm', 'above it'], ['gallbladder', 'under it'], ['inferior-vena-cava', 'behind it'], ['lesser-omentum', 'joins it to the stomach'], ['kidneys', 'the right one, under it'], ['suprarenal-glands', 'the right one, behind it']],
  'lesser-omentum': [['hepatic-artery-proper', 'in its free edge'], ['portal-vein', 'in its free edge'], ['bile-ducts', 'in its free edge'], 'duodenum'],
  'bile-ducts': [['pancreas', 'the last part runs behind its head']],
  pancreas: [['splenic-vein', 'behind it'], ['splenic-artery', 'along its upper border'], ['superior-mesenteric-vein', 'behind its neck'], ['superior-mesenteric-artery', 'in front of its uncinate process'], ['abdominal-aorta', 'behind it'], ['kidneys', 'the left one, behind it'], ['spleen', 'at its tail'], ['portal-vein', 'begins behind its neck'], ['celiac-ganglia', 'behind its upper border']],
  spleen: [['diaphragm', 'behind and above it'], ['kidneys', 'the left one, medial to it'], ...only('behind it, outside the diaphragm', ribs(9, 11))],
  kidneys: [['psoas-major', 'behind it'], ['quadratus-lumborum', 'behind it'], ['diaphragm', 'behind its upper part'], ['suprarenal-glands', 'on top'], ['subcostal-nerves', 'behind it'], ['iliohypogastric-nerves', 'behind it'], ['ilio-inguinal-nerves', 'behind it'], ...only('behind it', ribs(12))],
  ureters: [['psoas-major', 'behind it'], ['common-iliac-arteries', 'it crosses their end'], ['genitofemoral-nerves', 'behind it']],
  'suprarenal-glands': [['diaphragm', 'behind them'], ['inferior-vena-cava', 'the right one lies partly behind it'], ['pancreas', 'in front of the left one']],
  'abdominal-aorta': [['inferior-vena-cava', 'on its right'], ...only('behind it', L(1, 4)), ['duodenum', 'the third part crosses it'], ['renal-veins', 'the left one crosses it'], ['celiac-ganglia', 'around the celiac trunk'], ['splenic-vein', 'crosses it'], ['thoracic-duct', 'on its right, at the top']],
  'inferior-vena-cava': [...only('behind it', L(3, 5)), ['renal-arteries', 'the right one passes behind it'], ['common-iliac-arteries', 'the right one crosses its beginning']],
  'superior-mesenteric-artery': [['renal-veins', 'the left one runs under it'], ['splenic-vein', 'crosses its origin']],
  'celiac-trunk': [['celiac-ganglia', 'on both sides'], ['pancreas', 'below it']],
  'median-sacral-artery': [['sacrum', 'behind it'], ['vertebra-l5', 'behind it']],
  'inferior-epigastric-arteries': [['superior-epigastric-arteries', 'they join in the muscle']],
  'paraumbilical-veins': [['inferior-epigastric-veins', 'their branches join around the umbilicus'], ['superficial-epigastric-veins', 'their branches join around the umbilicus']],
  'left-gastric-artery': [['right-gastric-artery', 'they join on the lesser curvature']],
  'ascending-lumbar-veins': [['common-iliac-veins', 'it begins there'], ['psoas-major', 'behind it']],
  'subcostal-nerves': ribs(12),
  'femoral-nerves': [['psoas-major', 'it comes out on its lateral side'], ['iliacus', 'between it and the psoas']],
  'obturator-nerves': [['psoas-major', 'it comes out on its medial side'], ['internal-iliac-arteries', 'medial to it']],
  'genitofemoral-nerves': [['psoas-major', 'on its front'], ['external-iliac-arteries', 'its genital branch runs beside them']],
  'lateral-femoral-cutaneous-nerves': [['iliacus', 'behind it'], ['hip-bones', 'close to the anterior superior iliac spine'], ['psoas-major', 'it comes out on its lateral side']],
  'iliohypogastric-nerves': [['ilio-inguinal-nerves', 'both from L1'], ['quadratus-lumborum', 'behind it'], ['psoas-major', 'it comes out on its lateral side'], ['hip-bones', 'it runs just above the iliac crest']],
  'ilio-inguinal-nerves': [['quadratus-lumborum', 'behind it'], ['psoas-major', 'it comes out on its lateral side'], ['iliacus', 'behind it']],
  'lumbosacral-trunks': [['sacrum', 'it passes over its ala'], ['obturator-nerves', 'lateral to it'], ['psoas-major', 'medial to it'], ['vertebra-l5', 'beside it']],
  'splanchnic-nerves': [['diaphragm', 'they pass through its crura'], ['celiac-ganglia', 'the greater one ends there']],
  'celiac-ganglia': [['vagus-nerves', 'the posterior trunk gives them a branch'], ['suprarenal-glands', 'lateral to them'], ['inferior-vena-cava', 'in front of the right one']],
  'sympathetic-trunks': [['psoas-major', 'lateral to them'], ['abdominal-aorta', 'the left one lies beside it'], ['inferior-vena-cava', 'the right one lies behind it']],
  'lumbar-nodes': [['abdominal-aorta', 'on both sides of it'], ['inferior-vena-cava', 'around it']],
  'common-iliac-nodes': ['common-iliac-arteries'],
  'external-iliac-nodes': ['external-iliac-arteries', 'external-iliac-veins'],
  'celiac-nodes': [['celiac-trunk', 'around its origin']],
  'superior-mesenteric-nodes': [['superior-mesenteric-artery', 'around its origin']],
  'inferior-mesenteric-nodes': [['inferior-mesenteric-artery', 'around its origin']],
  'gastric-nodes': ['left-gastric-artery', 'right-gastric-artery'],
  'gastro-omental-nodes': ['gastro-omental-arteries'],
  'pyloric-nodes': [['gastroduodenal-artery', 'at its end']],
  'pancreaticosplenic-nodes': ['splenic-artery'],
  'pancreaticoduodenal-nodes': ['pancreaticoduodenal-arteries'],
  'hepatic-nodes': ['hepatic-artery-proper'],
  'mesenteric-nodes': ['jejunal-arteries', 'ileal-arteries'],
  'ileocolic-nodes': ['ileocolic-artery', 'appendicular-artery'],
  'colic-nodes': ['right-colic-artery', 'middle-colic-artery', 'left-colic-artery', 'sigmoid-arteries'],
  'paracolic-nodes': [['marginal-artery', 'they lie along it']],
}
