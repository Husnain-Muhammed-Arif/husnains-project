// What connects to what in the pelvis and buttock. relations.js adds these to its own lists, which explain the form.
// From Moore chapters 6 and 7 and Gray's chapters 5 and 6. The notes of the parts give the pages.
// What the abdomen and back have is not repeated.

const same = (value, ids) => Object.fromEntries(ids.map((id) => [id, value]))
const only = (words, ids) => ids.map((id) => [id, words])

export const ORIGIN = {
  'gluteus-maximus': [['hip-bones', 'ilium'], 'sacrum', 'coccyx', 'sacrotuberous-ligaments'],
  'gluteus-medius': [['hip-bones', 'ilium']],
  'gluteus-minimus': [['hip-bones', 'ilium']],
  'tensor-fasciae-latae': [['hip-bones', 'iliac spine and crest']],
  piriformis: ['sacrum', ['hip-bones', 'margin of the greater sciatic notch'], 'sacrotuberous-ligaments'],
  'obturator-internus': ['obturator-membranes', ['hip-bones', 'around the membrane']],
  'superior-gemellus': [['hip-bones', 'ischial spine']],
  'inferior-gemellus': [['hip-bones', 'ischial tuberosity']],
  'quadratus-femoris': [['hip-bones', 'ischial tuberosity']],
  'obturator-externus': ['obturator-membranes', ['hip-bones', 'around the obturator foramen']],
  'levator-ani': [['hip-bones', 'pubis and ischial spine'], 'tendinous-arches-levator-ani'],
  coccygeus: [['hip-bones', 'ischial spine']],
}

export const INSERTION = {
  'gluteus-maximus': ['iliotibial-tracts', ['femurs', 'gluteal tuberosity']],
  'gluteus-medius': [['femurs', 'greater trochanter']],
  'gluteus-minimus': [['femurs', 'greater trochanter']],
  'tensor-fasciae-latae': ['iliotibial-tracts'],
  piriformis: [['femurs', 'greater trochanter']],
  'obturator-internus': [['femurs', 'trochanteric fossa']],
  'superior-gemellus': [['femurs', 'with obturator internus']],
  'inferior-gemellus': [['femurs', 'with obturator internus']],
  'quadratus-femoris': [['femurs', 'intertrochanteric crest']],
  'obturator-externus': [['femurs', 'trochanteric fossa']],
  'levator-ani': ['perineal-body', 'coccyx', 'anococcygeal-ligament', ['anal-canal', 'its wall'], ['rectum', 'its wall']],
  coccygeus: ['sacrum', 'coccyx'],
}

export const ATTACHES_TO = {
  'pubic-symphysis': ['hip-bones'],
  'superior-pubic-ligament': ['hip-bones'],
  'inferior-pubic-ligament': ['hip-bones'],
  'obturator-membranes': ['hip-bones'],
  'tendinous-arches-levator-ani': ['hip-bones'],
  'anococcygeal-ligament': ['coccyx'],
  'acetabular-labra': ['hip-bones'],
  'ligaments-head-of-femur': ['hip-bones', 'femurs'],
  'hip-joint-capsules': ['hip-bones', 'femurs'],
  'iliofemoral-ligaments': ['hip-bones', 'femurs'],
  'pubofemoral-ligaments': ['hip-bones'],
  'ischiofemoral-ligaments': ['hip-bones', 'femurs'],
  'iliotibial-tracts': ['hip-bones'],
}

export const MEETS = {
  'hip-bones': [['femurs', 'hip joint']],
}

export const NERVE_SUPPLY = {
  'gluteus-maximus': ['inferior-gluteal-nerves'],
  ...same(['superior-gluteal-nerves'], ['gluteus-medius', 'gluteus-minimus', 'tensor-fasciae-latae']),
  piriformis: ['nerves-to-piriformis'],
  'obturator-internus': ['nerves-to-obturator-internus'],
  'superior-gemellus': ['nerves-to-obturator-internus'],
  'inferior-gemellus': ['nerves-to-quadratus-femoris'],
  'quadratus-femoris': ['nerves-to-quadratus-femoris'],
  'obturator-externus': ['obturator-nerves'],
  'levator-ani': ['nerves-to-levator-ani', ['pudendal-nerves', 'by its inferior rectal branches'], 'coccygeal-nerves'],
  coccygeus: ['coccygeal-nerves'],
  'external-anal-sphincter': [['pudendal-nerves', 'by its inferior rectal branches'], ['nerves-to-levator-ani', 'the deep part']],
}

// The gemelli have none: no book of ours names their artery.
export const BLOOD_SUPPLY = {
  'gluteus-maximus': ['inferior-gluteal-arteries', 'superior-gluteal-arteries'],
  ...same(['superior-gluteal-arteries'], ['gluteus-medius', 'gluteus-minimus', 'tensor-fasciae-latae']),
  piriformis: ['superior-gluteal-arteries', 'inferior-gluteal-arteries', 'lateral-sacral-arteries'],
  ...same(['inferior-gluteal-arteries'], ['obturator-internus', 'quadratus-femoris', 'levator-ani', 'coccygeus']),
  'obturator-externus': ['obturator-arteries'],
  'external-anal-sphincter': ['inferior-rectal-arteries'],
}

const PLEXUS_BRANCHES = ['sciatic-nerves', 'superior-gluteal-nerves', 'inferior-gluteal-nerves', 'posterior-femoral-cutaneous-nerves', 'pudendal-nerves', 'nerves-to-piriformis', 'nerves-to-obturator-internus', 'nerves-to-quadratus-femoris', 'nerves-to-levator-ani', 'pelvic-splanchnic-nerves']
export const NERVE_PARENT = {
  'sacral-plexus': [['lumbosacral-trunks', 'it brings L4 and L5'], ['spinal-nerves', 'anterior rami of S1 to S4']],
  ...same(['sacral-plexus'], PLEXUS_BRANCHES),
  'coccygeal-nerves': [['spinal-nerves', 'anterior rami of S4 and S5']],
  'hypogastric-plexuses': [['pelvic-splanchnic-nerves', 'they join its lower parts']],
}

export const ARTERY_PARENT = {
  ...same(['internal-iliac-arteries'], ['superior-gluteal-arteries', 'inferior-gluteal-arteries', 'internal-pudendal-arteries', 'obturator-arteries', 'inferior-vesical-arteries', 'middle-rectal-arteries', 'lateral-sacral-arteries']),
  'superior-vesical-arteries': [['internal-iliac-arteries', 'by the umbilical artery']],
  'inferior-rectal-arteries': ['internal-pudendal-arteries'],
}

export const RUNS_WITH = {
  'superior-gluteal-arteries': ['superior-gluteal-nerves', 'superior-gluteal-veins'],
  'inferior-gluteal-arteries': ['inferior-gluteal-nerves', 'inferior-gluteal-veins'],
  'internal-pudendal-arteries': ['internal-pudendal-veins', 'pudendal-nerves'],
  'obturator-arteries': ['obturator-veins', 'obturator-nerves'],
  'middle-rectal-arteries': ['middle-rectal-veins'],
  'lateral-sacral-arteries': ['lateral-sacral-veins'],
  'inferior-rectal-arteries': ['inferior-rectal-veins', ['pudendal-nerves', 'its inferior rectal branches']],
}

export const DRAINS_INTO = {
  ...same(['internal-iliac-veins'], ['superior-gluteal-veins', 'inferior-gluteal-veins', 'internal-pudendal-veins', 'obturator-veins', 'vesical-veins', 'middle-rectal-veins', 'lateral-sacral-veins']),
  'inferior-rectal-veins': ['internal-pudendal-veins'],
  'median-sacral-veins': [['common-iliac-veins', 'the left one']],
  'rectal-venous-plexus': ['superior-rectal-vein', 'middle-rectal-veins', 'inferior-rectal-veins'],
  'urinary-bladder': [['vesical-veins', 'through the vesical venous plexus']],
  rectum: ['rectal-venous-plexus'],
  'anal-canal': ['rectal-venous-plexus'],
}

export const PASSES_ON = {
  'sigmoid-colon': ['rectum'],
  rectum: ['anal-canal'],
  ureters: [['urinary-bladder', 'urine']],
}

export const ORGAN_BLOOD = {
  'urinary-bladder': [['superior-vesical-arteries', 'the upper part'], ['inferior-vesical-arteries', 'the neck and lower back']],
  rectum: [['superior-rectal-artery', 'the upper part'], 'middle-rectal-arteries', ['inferior-rectal-arteries', 'the lowest part']],
  'anal-canal': [['superior-rectal-artery', 'above the pectinate line'], ['inferior-rectal-arteries', 'below the pectinate line'], 'middle-rectal-arteries'],
}

const PELVIC = ['pelvic-splanchnic-nerves', 'hypogastric-plexuses']
export const ORGAN_NERVES = {
  'urinary-bladder': PELVIC,
  rectum: PELVIC,
  'anal-canal': [['hypogastric-plexuses', 'above the pectinate line'], ['pudendal-nerves', 'below the pectinate line']],
}

export const SENDS_LYMPH = {
  'urinary-bladder': [['external-iliac-nodes', 'the upper sides'], ['internal-iliac-nodes', 'the back and neck'], ['sacral-nodes', 'some from the neck']],
  rectum: [['pararectal-nodes', 'the upper half'], ['sacral-nodes', 'on the way up, or straight from the lower half'], ['internal-iliac-nodes', 'the lowest part']],
  'anal-canal': [['internal-iliac-nodes', 'above the pectinate line'], ['superficial-inguinal-nodes', 'below the pectinate line']],
  'sacral-nodes': ['internal-iliac-nodes', 'common-iliac-nodes'],
  'gluteal-nodes': ['internal-iliac-nodes', 'external-iliac-nodes', 'common-iliac-nodes'],
  'internal-iliac-nodes': ['common-iliac-nodes'],
  'superficial-inguinal-nodes': ['external-iliac-nodes'],
}

export const LIES_OVER = {
  'skin-buttock': ['gluteus-maximus', ['gluteus-medius', 'the upper part'], ['sciatic-nerves', 'deep, under the medial and lower part']],
  'skin-hip': ['iliotibial-tracts', 'tensor-fasciae-latae', ['gluteus-medius', 'above'], ['femurs', 'the greater trochanter']],
  'skin-perineum': ['external-anal-sphincter', 'perineal-body', ['levator-ani', 'deep']],
  'skin-anterior-thigh': [['superficial-inguinal-nodes', 'just under the skin'], ['femoral-nerves', 'below the inguinal ligament'], ['iliacus', 'deep']],
  'skin-medial-thigh': [['obturator-externus', 'deep']],
  'skin-posterior-thigh': ['posterior-femoral-cutaneous-nerves', ['sciatic-nerves', 'deep']],
}

// Again a list of its own: see FEELS in chest-relations.js.
export const FEELS = {
  'subcostal-nerves': [['skin-hip', 'the upper part']],
  'iliohypogastric-nerves': [['skin-buttock', 'the upper lateral part'], ['skin-hip', 'the upper part']],
  'ilio-inguinal-nerves': [['skin-perineum', 'the front'], ['skin-medial-thigh', 'the top']],
  'genitofemoral-nerves': [['skin-anterior-thigh', 'just under the groin']],
  'lateral-femoral-cutaneous-nerves': [['skin-anterior-thigh', 'the lateral part'], 'skin-hip'],
  'femoral-nerves': [['skin-anterior-thigh', 'the lower part'], ['skin-medial-thigh', 'the front']],
  'obturator-nerves': [['skin-medial-thigh', 'the middle of the thigh']],
  'superior-cluneal-nerves': [['skin-buttock', 'the upper part']],
  'middle-cluneal-nerves': [['skin-buttock', 'near the cleft']],
  'posterior-femoral-cutaneous-nerves': ['skin-posterior-thigh', ['skin-buttock', 'the lower part'], ['skin-perineum', 'the sides'], ['skin-medial-thigh', 'the top']],
  'pudendal-nerves': ['skin-perineum'],
  'coccygeal-nerves': [['skin-perineum', 'behind the anus']],
}

export const NEXT_TO = {
  piriformis: [['superior-gluteal-nerves', 'it comes out above'], ['superior-gluteal-arteries', 'it comes out above'], ['inferior-gluteal-nerves', 'it comes out below'], ['inferior-gluteal-arteries', 'it comes out below'], ['sciatic-nerves', 'it usually comes out below'], ['pudendal-nerves', 'it comes out below']],
  'sacrospinous-ligaments': [['pudendal-nerves', 'it hooks around it'], ['coccygeus', 'the muscle lies on it']],
  'obturator-internus': [['pudendal-nerves', 'its canal is in the fascia of the muscle'], ['internal-pudendal-arteries', 'in the pudendal canal'], ['obturator-internus-bursae', 'between it and the bone']],
  'external-anal-sphincter': [['perineal-body', 'joined to it in front'], ['anococcygeal-ligament', 'joined to it behind'], ['anal-canal', 'around it'], ['levator-ani', 'it blends with puborectalis']],
  'urinary-bladder': [['pubic-symphysis', 'behind it']],
  rectum: [['sacrum', 'in front of it'], ['coccyx', 'in front of it'], ['median-sacral-artery', 'behind it']],
  'gluteal-bursae': [['gluteus-maximus', 'under it'], ['femurs', 'on the greater trochanter']],
  'iliopectineal-bursae': [['psoas-major', 'between it and the hip joint'], ['iliacus', 'under it'], ['hip-joint-capsules', 'in front of it']],
  'pubofemoral-ligaments': [['iliofemoral-ligaments', 'it blends with it']],
  'sciatic-nerves': [['quadratus-femoris', 'it runs behind it'], ['obturator-internus', 'it runs behind it'], ['posterior-femoral-cutaneous-nerves', 'beside it']],
  'obturator-membranes': [['obturator-nerves', 'through the gap at its top'], ['obturator-arteries', 'through the gap at its top']],
}
