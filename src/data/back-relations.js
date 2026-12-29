// What connects to what in the back. relations.js adds these to its own lists, which explain the form.
// From Moore chapter 2 and Gray's chapter 2. The notes of the parts give the pages. What the chest and abdomen have is not repeated.

const row = (letter, from, last) => Array.from({ length: last - from + 1 }, (_, i) => `vertebra-${letter}${from + i}`)
const C = (from, last = from) => [...(from < 2 ? ['atlas'] : []), ...(from < 3 && last > 1 ? ['axis'] : []), ...row('c', Math.max(from, 3), last)]
const T = (from, last = from) => row('t', from, last)
const L = (from, last = from) => row('l', from, last)
const ribs = (from, last = from) => Array.from({ length: last - from + 1 }, (_, i) => `rib-${from + i}`)
const same = (value, ids) => Object.fromEntries(ids.map((id) => [id, value]))
const only = (words, ids) => ids.map((id) => [id, words])

const ERECTOR = [['hip-bones', 'iliac crest'], 'sacrum', ...L(4, 5), 'sacro-iliac-ligaments']
export const ORIGIN = {
  splenius: ['nuchal-ligament', ...C(7), ...T(1, 6)],
  iliocostalis: [...ERECTOR, ...only('the parts of the thorax and neck', ribs(3, 12))],
  longissimus: [...ERECTOR, ...only('the parts of the neck and head', T(1, 5))],
  spinalis: [...only('spinous process', T(11, 12)), ...only('spinous process', L(1)), ...only('the part of the neck', C(7))],
  semispinalis: [...only('transverse processes', T(1, 10)), ...only('articular processes, the part of the head', C(4, 6)), ...only('the part of the head', C(7))],
  multifidus: ['sacrum', ['hip-bones', 'posterior superior iliac spine'], 'sacro-iliac-ligaments', ...only('mammillary process', L(1, 5)), ...only('transverse process', T(1, 3)), ...only('articular process', C(4, 7))],
  rotatores: only('transverse processes', T(1, 12)),
  interspinales: [...C(3, 7), ...L(1, 5)],
  intertransversarii: [...C(2, 7), ...L(1, 5)],
  'rectus-capitis-posterior-major': [['axis', 'spinous process']],
  'rectus-capitis-posterior-minor': [['atlas', 'posterior tubercle']],
  'obliquus-capitis-inferior': [['axis', 'spinous process']],
  'obliquus-capitis-superior': [['atlas', 'transverse process']],
  'latissimus-dorsi': ['thoracolumbar-fascia'],
}

export const INSERTION = {
  splenius: [['occipital-bone', 'splenius capitis, also on the mastoid process'], ...only('splenius cervicis', C(1, 3))],
  iliocostalis: [...only('angles', ribs(1, 12)), ...only('transverse processes', C(4, 7))],
  longissimus: [...only('beside the tubercles', ribs(3, 12)), ...only('transverse processes', T(1, 12)), ...only('transverse processes', C(2, 6))],
  spinalis: [...only('spinous processes', T(1, 8)), ['axis', 'the part of the neck']],
  semispinalis: [['occipital-bone', 'semispinalis capitis'], ...only('spinous processes', C(2, 7)), ...only('spinous processes', T(1, 4))],
  multifidus: [...only('spinous processes', C(2, 7)), ...only('spinous processes', T(1, 12)), ...only('spinous processes', L(1, 5))],
  'rectus-capitis-posterior-major': [['occipital-bone', 'lateral part of the inferior nuchal line']],
  'rectus-capitis-posterior-minor': [['occipital-bone', 'medial part of the inferior nuchal line']],
  'obliquus-capitis-inferior': [['atlas', 'transverse process']],
  'obliquus-capitis-superior': [['occipital-bone', 'between the superior and inferior nuchal lines']],
}

export const ATTACHES_TO = {
  'intervertebral-discs': C(2, 7),
  'anterior-longitudinal-ligament': [['occipital-bone', 'in front of the foramen magnum'], ...C(1, 7)],
  'posterior-longitudinal-ligament': C(2, 7),
  'ligamenta-flava': C(1, 7),
  'interspinous-ligaments': C(2, 7),
  'supraspinous-ligament': [...C(7), ['nuchal-ligament', 'it joins it at the neck']],
  'facet-joints': [...C(2, 7), ...T(1, 12), ...L(1, 5), 'sacrum'],
  'nuchal-ligament': [['occipital-bone', 'external occipital protuberance and the edge of the foramen magnum'], ...C(1, 7)],
  'cruciate-ligament-atlas': [['atlas', 'the transverse ligament, between its lateral masses'], ['axis', 'the lower band, to its body'], ['occipital-bone', 'the upper band']],
  'alar-ligaments': [['axis', 'the sides of the dens'], ['occipital-bone', 'the edges of the foramen magnum']],
  'tectorial-membrane': [['axis', 'its body'], ['occipital-bone', 'inside, above the foramen magnum'], ['posterior-longitudinal-ligament', 'it is its upper continuation']],
  'atlanto-occipital-membranes': [['atlas', 'its two arches'], ['occipital-bone', 'the edges of the foramen magnum']],
  'thoracolumbar-fascia': [...only('spinous processes', T(1, 12)), ...L(1, 5), 'sacrum', ['hip-bones', 'iliac crest'], ...only('angles', ribs(3, 11)), ['rib-12', 'the middle layer']],
  'sacro-iliac-ligaments': ['sacrum', ['hip-bones', 'the ilium']],
  'sacrotuberous-ligaments': ['sacrum', 'coccyx', ['hip-bones', 'posterior ilium and ischial tuberosity']],
  'sacrospinous-ligaments': ['sacrum', 'coccyx', ['hip-bones', 'ischial spine']],
}

export const MEETS = {
  'occipital-bone': ['atlas'],
  atlas: ['axis'],
  axis: C(3),
  ...Object.fromEntries([3, 4, 5, 6].map((n) => [`vertebra-c${n}`, C(n + 1)])),
  'vertebra-c7': T(1),
  sacrum: ['coccyx'],
}

const RAMI = ['posterior-rami']
export const NERVE_SUPPLY = {
  ...same(RAMI, ['splenius', 'iliocostalis', 'longissimus', 'spinalis', 'multifidus', 'rotatores', 'interspinales', 'levatores-costarum']),
  semispinalis: [...RAMI, ['suboccipital-nerves', 'the part of the head'], ['greater-occipital-nerves', 'the part of the head']],
  intertransversarii: [['posterior-rami', 'most of them'], ['spinal-nerves', 'by the anterior rami, those of the neck']],
  ...same(['suboccipital-nerves'], ['rectus-capitis-posterior-major', 'rectus-capitis-posterior-minor', 'obliquus-capitis-inferior', 'obliquus-capitis-superior']),
}

const NECK = ['deep-cervical-arteries', 'vertebral-arteries', 'occipital-arteries'], TRUNK = [['dorsal-branches-segmental', 'of the intercostal, subcostal and lumbar arteries']]
export const BLOOD_SUPPLY = {
  splenius: ['occipital-arteries', 'transverse-cervical-artery', 'deep-cervical-arteries'],
  semispinalis: [...NECK, ...TRUNK],
  ...same(TRUNK, ['iliocostalis', 'longissimus', 'spinalis', 'rotatores', 'levatores-costarum']),
  ...same([...TRUNK, ['deep-cervical-arteries', 'in the neck']], ['multifidus', 'interspinales', 'intertransversarii']),
  ...same(['vertebral-arteries', 'occipital-arteries'], ['rectus-capitis-posterior-major', 'rectus-capitis-posterior-minor', 'obliquus-capitis-inferior', 'obliquus-capitis-superior']),
}

export const NERVE_PARENT = {
  'spinal-nerve-roots': ['spinal-cord'],
  'cauda-equina': [['spinal-cord', 'its lumbar and sacral segments']],
  'spinal-ganglia': [['spinal-nerve-roots', 'on the posterior root'], ['cauda-equina', 'on the posterior root']],
  'spinal-nerves': [['spinal-nerve-roots', 'both roots join'], ['cauda-equina', 'both roots join']],
  'posterior-rami': ['spinal-nerves'],
  'suboccipital-nerves': [['spinal-nerves', 'posterior ramus of C1']],
  'greater-occipital-nerves': [['spinal-nerves', 'posterior ramus of C2']],
  'third-occipital-nerves': [['spinal-nerves', 'posterior ramus of C3']],
  'superior-cluneal-nerves': [['spinal-nerves', 'posterior rami of L1 to L3']],
  'middle-cluneal-nerves': [['spinal-nerves', 'posterior rami of S1 to S3']],
  'intercostal-nerves': [['spinal-nerves', 'anterior rami of T1 to T11']],
  'subcostal-nerves': [['spinal-nerves', 'anterior ramus of T12']],
  'filum-terminale': [['spinal-cord', 'from the tip of the conus medullaris']],
}

const SEGMENTAL = ['posterior-intercostal-arteries', 'subcostal-arteries', 'lumbar-arteries']
export const ARTERY_PARENT = {
  'vertebral-arteries': ['subclavian-arteries'],
  'deep-cervical-arteries': [['subclavian-arteries', 'by the costocervical trunk']],
  'anterior-spinal-artery': [['vertebral-arteries', 'by two branches that join']],
  'posterior-spinal-arteries': [['vertebral-arteries', 'or from its posterior inferior cerebellar branch']],
  'spinal-branches': [['vertebral-arteries', 'in the neck'], 'deep-cervical-arteries', ...SEGMENTAL],
  'radicular-arteries': ['spinal-branches'],
  'segmental-medullary-arteries': ['spinal-branches'],
  'dorsal-branches-segmental': SEGMENTAL,
}

export const RUNS_WITH = {
  'vertebral-veins': ['vertebral-arteries'],
  'dorsal-branches-segmental': ['posterior-rami'],
  'intervertebral-veins': [['spinal-nerves', 'through the same foramina']],
  'radicular-arteries': [['spinal-nerve-roots', 'on the roots']],
  'greater-occipital-nerves': [['occipital-arteries', 'on the back of the head']],
}

export const DRAINS_INTO = {
  'spinal-veins': ['internal-vertebral-venous-plexus'],
  'basivertebral-veins': ['internal-vertebral-venous-plexus', 'external-vertebral-venous-plexus'],
  'internal-vertebral-venous-plexus': ['intervertebral-veins'],
  'external-vertebral-venous-plexus': ['intervertebral-veins'],
  'intervertebral-veins': [['vertebral-veins', 'in the neck'], 'posterior-intercostal-veins', 'subcostal-veins', 'lumbar-veins'],
  'vertebral-veins': [['brachiocephalic-veins', 'at the root of the neck']],
}

export const LIES_OVER = {
  'skin-occiput': ['occipital-bone', 'greater-occipital-nerves', 'occipital-arteries'],
  'skin-nape': ['trapezius', 'nuchal-ligament', ['splenius', 'deep to the trapezius'], ['semispinalis', 'deep to the splenius']],
  'skin-mid-back': [['longissimus', 'beside the spinous processes'], ['iliocostalis', 'lateral to the longissimus']],
  'skin-lower-back': [['thoracolumbar-fascia', 'it covers the deep muscles'], 'longissimus', 'iliocostalis'],
  'skin-sacral': ['sacrum', 'sacro-iliac-ligaments', ['multifidus', 'on the back of the sacrum'], ['coccyx', 'below it']],
}

export const INSIDE = {
  'filum-terminale': [['spinal-dura', 'its upper part']],
  'cauda-equina': ['spinal-dura'],
}

export const HOLDS = {
  'denticulate-ligaments': ['spinal-cord', ['spinal-dura', 'their tips end on it']],
  'filum-terminale': [['coccyx', 'it ends on its back']],
}

export const ORGAN_BLOOD = {
  'spinal-cord': [['anterior-spinal-artery', 'the front two thirds'], ['posterior-spinal-arteries', 'the back third'], ['segmental-medullary-arteries', 'strengthen both']],
}

// Again a list of its own: see FEELS in chest-relations.js.
export const FEELS = {
  'greater-occipital-nerves': ['skin-occiput', ['skin-nape', 'the upper part']],
  'third-occipital-nerves': [['skin-nape', 'the upper part'], ['skin-occiput', 'the lowest part']],
  'posterior-rami': ['skin-nape', ['skin-shoulder-blade', 'near the middle'], ['skin-mid-back', 'near the middle'], 'skin-lower-back', ['skin-sacral', 'the lowest part']],
  'superior-cluneal-nerves': [['skin-lower-back', 'the lowest part']],
  'middle-cluneal-nerves': ['skin-sacral'],
}

export const NEXT_TO = {
  'spinal-dura': [['spinal-cord', 'inside it'], ['internal-vertebral-venous-plexus', 'around it, in the epidural space'], ['spinal-nerve-roots', 'it covers them up to the ganglia']],
  'cauda-equina': [['filum-terminale', 'in the middle of it']],
  'spinal-cord': [['cauda-equina', 'below its end'], ...only('its end lies in front of the disc between them', L(1, 2))],
  'vertebral-arteries': [...only('it passes through their transverse foramina', C(1, 6)), ['suboccipital-nerves', 'below it, on the arch of the atlas'], ['atlanto-occipital-membranes', 'it pierces the posterior one']],
  'suboccipital-nerves': [['atlas', 'it runs over its posterior arch'], 'semispinalis'],
  'greater-occipital-nerves': [['obliquus-capitis-inferior', 'it comes out below it'], ['semispinalis', 'it pierces it'], ['trapezius', 'it pierces it']],
  'third-occipital-nerves': [['semispinalis', 'it pierces it'], ['trapezius', 'it pierces it']],
  'superior-cluneal-nerves': [['hip-bones', 'they cross the iliac crest']],
  'spinal-ganglia': [['intervertebral-discs', 'in front of them'], ['facet-joints', 'behind them']],
  'posterior-rami': [['facet-joints', 'their medial branches supply them']],
  'occipital-arteries': [['obliquus-capitis-superior', 'it crosses it'], ['semispinalis', 'it crosses it']],
  'deep-cervical-arteries': [['semispinalis', 'in the back of the neck']],
  splenius: [['trapezius', 'covers it'], ['semispinalis', 'under it']],
  iliocostalis: [['longissimus', 'medial to it'], ['thoracolumbar-fascia', 'covers it']],
  longissimus: [['spinalis', 'medial to it'], ['thoracolumbar-fascia', 'covers it']],
  semispinalis: [['multifidus', 'under it'], ['longissimus', 'covers it lower down']],
  multifidus: [['rotatores', 'under it'], ['longissimus', 'covers it']],
  'rectus-capitis-posterior-major': [['obliquus-capitis-superior', 'they form the suboccipital triangle'], ['obliquus-capitis-inferior', 'they form the suboccipital triangle'], ['rectus-capitis-posterior-minor', 'medial to it']],
  'obliquus-capitis-inferior': [['obliquus-capitis-superior', 'they form the suboccipital triangle']],
  'cruciate-ligament-atlas': [['tectorial-membrane', 'covers it from behind'], ['alar-ligaments', 'in front of its upper band']],
  'facet-joints': [['ligamenta-flava', 'in front of them']],
  'thoracolumbar-fascia': [['quadratus-lumborum', 'between its middle and anterior layers'], ['transversus-abdominis', 'starts on it'], ['serratus-posterior-inferior', 'grown together with it']],
}
