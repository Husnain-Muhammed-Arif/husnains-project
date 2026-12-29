import { PARTS } from '../data/parts.js'

// Finds the names of other parts inside a sentence of the notes, so they can be tapped.

const ORDINAL = { First: '1st', Second: '2nd', Third: '3rd', Fourth: '4th', Fifth: '5th', Sixth: '6th', Seventh: '7th', Eighth: '8th', Ninth: '9th', Tenth: '10th', Eleventh: '11th', Twelfth: '12th' }
const TWELVE = Array.from({ length: 12 }, (_, i) => i + 1)

// Other ways the notes write a name. Only wordings that can mean nothing else.
const ALSO = {
  ...Object.fromEntries(TWELVE.map((n) => [`rib-${n}`, [`rib ${n}`]])),
  ...Object.fromEntries(TWELVE.map((n) => [`vertebra-t${n}`, [`vertebra t${n}`]])),
  'costal-cartilages': ['costal cartilage'],
  'aortic-arch': ['aortic arch'],
  'common-carotid-arteries': ['common carotid artery', 'left common carotid', 'right common carotid', 'common carotid'],
  'subclavian-arteries': ['subclavian artery'],
  'internal-thoracic-arteries': ['internal thoracic artery'],
  'musculophrenic-arteries': ['musculophrenic artery', 'musculophrenic'],
  'superior-epigastric-arteries': ['superior epigastric artery'],
  'supreme-intercostal-arteries': ['supreme intercostal artery'],
  'posterior-intercostal-arteries': ['posterior intercostal artery'],
  'subcostal-arteries': ['subcostal artery'],
  'brachiocephalic-veins': ['brachiocephalic vein'],
  'subclavian-veins': ['subclavian vein'],
  'internal-jugular-veins': ['internal jugular vein'],
  'posterior-intercostal-veins': ['posterior intercostal vein'],
  'internal-thoracic-veins': ['internal thoracic vein'],
  'right-pulmonary-veins': ['right pulmonary vein'],
  'left-pulmonary-veins': ['left pulmonary vein'],
  'small-cardiac-vein': ['small cardiac vein', 'anterior cardiac veins'],
  'posterior-veins-of-left-ventricle': ['posterior vein of left ventricle'],
  'intercostal-nerves': ['intercostal nerve'],
  'vagus-nerves': ['vagus nerve', 'vagus'],
  'phrenic-nerves': ['phrenic nerve'],
  'recurrent-laryngeal-nerves': ['left recurrent laryngeal nerve', 'right recurrent laryngeal nerve', 'recurrent laryngeal nerve'],
  pericardium: ['heart sac'],
  'sympathetic-trunks': ['sympathetic trunk'],
  'intercostobrachial-nerves': ['intercostobrachial nerve'],
  trachea: ['windpipe'],
  esophagus: ['food pipe'],
  'main-bronchi': ['left main bronchus', 'right main bronchus', 'main bronchus'],
  'papillary-muscles-right': ['papillary muscles of the tricuspid valve'],
  'segmental-bronchi-right': ['right segmental bronchi'],
  'segmental-bronchi-left': ['left segmental bronchi'],
  'lobar-bronchi': ['lobar bronchus'],
  'biceps-brachii': ['biceps'],
  'triceps-brachii': ['triceps'],
  'interosseous-membrane': ['interosseous membrane'],
  'annular-ligament': ['annular ligament'],
  'tfcc-disc': ['articular disc'],
  'mcp-collateral': ['collateral ligaments of the knuckles'],
  'ip-collateral': ['collateral ligaments of the finger joints'],
  'coracoclavicular-ligament': ['conoid ligament', 'trapezoid ligament'],
  'inferior-transverse-scapular': ['spinoglenoid ligament'],
  'shoulder-capsule': ['capsule of the shoulder joint'],
  'glenohumeral-ligaments': ['glenohumeral ligament'],
  'superficial-radial-nerve': ['superficial radial nerve'],
  'deep-radial-nerve': ['deep radial nerve'],
  'dorsal-venous-network': ['dorsal venous network'],
  'plexus-roots': ['roots of the plexus'],
  'superior-trunk': ['superior trunk'],
  'middle-trunk': ['middle trunk'],
  'inferior-trunk': ['inferior trunk'],
  'lateral-cord': ['lateral cord'],
  'medial-cord': ['medial cord'],
  'posterior-cord': ['posterior cord'],
  'posterior-brachial-cutaneous': ['posterior cutaneous nerve of the arm'],
  'profunda-brachii-artery': ['profunda brachii', 'deep brachial artery', 'deep artery of the arm'],
  'extensor-hoods': ['extensor hood', 'extensor expansion', 'extensor expansions'],
  'lateral-bands': ['lateral bands'],
  atlas: ['atlas'],
  ...Object.fromEntries([3, 4, 5, 6, 7].map((n) => [`vertebra-c${n}`, [`vertebra c${n}`]])),
  'vertebral-arteries': ['vertebral arteries'],
  'occipital-arteries': ['occipital arteries'],
  'deep-cervical-arteries': ['deep cervical arteries'],
  'anterior-spinal-artery': ['anterior spinal artery'],
  'segmental-medullary-arteries': ['segmental medullary artery'],
  'spinal-ganglia': ['spinal ganglion'],
  'posterior-rami': ['posterior ramus'],
  'suboccipital-nerves': ['suboccipital nerve'],
  'greater-occipital-nerves': ['greater occipital nerve'],
  'third-occipital-nerves': ['third occipital nerve'],
  'superior-cluneal-nerves': ['superior cluneal nerve'],
  'middle-cluneal-nerves': ['middle cluneal nerve'],
}

// These contain a part's name but mean something else, so they are left as plain text.
const NOT_PARTS = [
  'median basilic vein',
  'supinator crest',
  'ascending lumbar and right subcostal vein',
  'trapezoid line',
  'articular disc of the sternoclavicular joint',
  'superficial radial veins',
  'radial collateral and annular ligaments',
  'posterior interosseous artery and nerve',
]

const phrases = new Map(NOT_PARTS.map((text) => [text, null]))
for (const { id, name } of PARTS) {
  phrases.set(name.toLowerCase(), id)
  const [first] = name.split(' ')
  if (ORDINAL[first]) phrases.set(name.replace(first, ORDINAL[first]).toLowerCase(), id)
  for (const text of ALSO[id] ?? []) phrases.set(text, id)
}

// Longest first, so "deep branch of the radial nerve" wins over "radial nerve".
// "of" also matches "of the".
const pattern = new RegExp(
  `\\b(?:${[...phrases.keys()]
    .sort((a, b) => b.length - a.length)
    .map((text) => text.replace(/[()]/g, '\\$&').replaceAll(' of ', ' of (?:the )?'))
    .join('|')})(?!\\w)`,
  'gi',
)

const idOf = (text) => {
  const plain = text.toLowerCase()
  return phrases.get(plain) ?? phrases.get(plain.replaceAll(' of the ', ' of ')) ?? null
}

// "Under the radial artery." -> ["Under the ", { text: "radial artery", id: "radial-artery" }, "."]
export function withLinks(text, ownId) {
  const pieces = []
  let end = 0
  for (const match of text.matchAll(pattern)) {
    const id = idOf(match[0])
    if (!id || id === ownId) continue
    if (match.index > end) pieces.push(text.slice(end, match.index))
    pieces.push({ text: match[0], id })
    end = match.index + match[0].length
  }
  if (end < text.length) pieces.push(text.slice(end))
  return pieces
}
