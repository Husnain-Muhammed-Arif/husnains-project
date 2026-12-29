import * as abdomen from './abdomen-relations.js'
import * as back from './back-relations.js'
import * as chest from './chest-relations.js'
import * as pelvis from './pelvis-relations.js'
import { PARTS, partById, wholeOf } from './parts.js'

// The one list of what connects to what. "Show related" and Injury mode read from here.
// Everything here also stands in the notes, and relations.test.js checks that they agree.
// An entry is a part ID, or [part ID, a few words about how].

const fingers = (bone, ...numbers) => numbers.map((n) => `${bone}-${n}`)
const via = (words, ids) => ids.map((id) => [id, words])
const EXPANSION = 'through the extensor expansion'

// part: which part of a muscle this nerve supplies, when two nerves share it.
export const NERVE_SUPPLY = {
  'palmaris-longus': ['median-nerve'],
  'flexor-carpi-radialis': ['median-nerve'],
  'flexor-carpi-ulnaris': ['ulnar-nerve'],
  'pronator-teres': ['median-nerve'],
  'flexor-digitorum-superficialis': ['median-nerve'],
  'flexor-digitorum-profundus': [
    ['anterior-interosseous-nerve', 'index and middle fingers'],
    ['ulnar-nerve', 'ring and little fingers'],
  ],
  'flexor-pollicis-longus': ['anterior-interosseous-nerve'],
  'pronator-quadratus': ['anterior-interosseous-nerve'],
  brachioradialis: ['radial-nerve'],
  'extensor-carpi-radialis-longus': ['radial-nerve'],
  'extensor-carpi-radialis-brevis': [['deep-radial-nerve', 'the exact branch varies']],
  'extensor-digitorum': ['posterior-interosseous-nerve'],
  'extensor-digiti-minimi': ['posterior-interosseous-nerve'],
  'extensor-carpi-ulnaris': ['posterior-interosseous-nerve'],
  anconeus: ['radial-nerve'],
  supinator: ['deep-radial-nerve'],
  'abductor-pollicis-longus': ['posterior-interosseous-nerve'],
  'extensor-pollicis-brevis': ['posterior-interosseous-nerve'],
  'extensor-pollicis-longus': ['posterior-interosseous-nerve'],
  'extensor-indicis': ['posterior-interosseous-nerve'],
  'abductor-pollicis-brevis': [['median-nerve', 'recurrent branch']],
  'flexor-pollicis-brevis': [
    ['median-nerve', 'superficial head, by the recurrent branch'],
    ['ulnar-deep-branch', 'deep head, usually'],
  ],
  'opponens-pollicis': [['median-nerve', 'recurrent branch']],
  'adductor-pollicis': ['ulnar-deep-branch'],
  'abductor-digiti-minimi': ['ulnar-deep-branch'],
  'flexor-digiti-minimi-brevis': ['ulnar-deep-branch'],
  'opponens-digiti-minimi': ['ulnar-deep-branch'],
  lumbricals: [
    ['median-digital-branches', '1st and 2nd, for the index and middle fingers'],
    ['ulnar-deep-branch', '3rd and 4th, for the ring and little fingers'],
  ],
  'dorsal-interossei': ['ulnar-deep-branch'],
  'palmar-interossei': ['ulnar-deep-branch'],
  deltoid: ['axillary-nerve'],
  supraspinatus: ['suprascapular-nerve'],
  infraspinatus: ['suprascapular-nerve'],
  'teres-minor': ['axillary-nerve'],
  subscapularis: [['upper-subscapular-nerve', 'upper part'], ['lower-subscapular-nerve', 'lower part']],
  'teres-major': ['lower-subscapular-nerve'],
  'biceps-brachii': ['musculocutaneous-nerve'],
  coracobrachialis: ['musculocutaneous-nerve'],
  brachialis: ['musculocutaneous-nerve', ['radial-nerve', 'a small lateral part']],
  'triceps-brachii': ['radial-nerve'],
  'pectoralis-major': ['lateral-pectoral-nerve', ['medial-pectoral-nerve', 'sternocostal head']],
  'pectoralis-minor': ['medial-pectoral-nerve'],
  subclavius: ['nerve-to-subclavius'],
  'serratus-anterior': ['long-thoracic-nerve'],
  trapezius: ['accessory-nerve'],
  'latissimus-dorsi': ['thoracodorsal-nerve'],
  'levator-scapulae': [['dorsal-scapular-nerve', 'in part. The rest comes directly from C3 and C4']],
  'rhomboid-minor': ['dorsal-scapular-nerve'],
  'rhomboid-major': ['dorsal-scapular-nerve'],
  ...chest.NERVE_SUPPLY,
  ...abdomen.NERVE_SUPPLY,
  ...back.NERVE_SUPPLY,
  ...pelvis.NERVE_SUPPLY,
}

const BLOOD_SUPPLY = {
  'palmaris-longus': ['ulnar-artery'],
  'flexor-carpi-radialis': ['ulnar-artery', 'radial-artery'],
  'flexor-carpi-ulnaris': ['ulnar-artery'],
  'pronator-teres': ['ulnar-artery', 'radial-artery'],
  'flexor-digitorum-superficialis': ['ulnar-artery', 'radial-artery'],
  'flexor-digitorum-profundus': ['ulnar-artery', 'anterior-interosseous-artery'],
  'flexor-pollicis-longus': ['anterior-interosseous-artery'],
  'pronator-quadratus': ['anterior-interosseous-artery'],
  brachioradialis: ['radial-artery', 'radial-recurrent-artery'],
  'extensor-carpi-radialis-longus': ['radial-artery'],
  'extensor-carpi-radialis-brevis': ['radial-artery'],
  'extensor-digitorum': ['posterior-interosseous-artery'],
  'extensor-digiti-minimi': ['posterior-interosseous-artery'],
  'extensor-carpi-ulnaris': ['posterior-interosseous-artery'],
  anconeus: ['posterior-interosseous-artery'],
  supinator: via('by its recurrent branch', ['radial-artery']),
  'abductor-pollicis-longus': ['anterior-interosseous-artery', 'posterior-interosseous-artery'],
  'extensor-pollicis-brevis': ['anterior-interosseous-artery', 'posterior-interosseous-artery'],
  'extensor-pollicis-longus': ['anterior-interosseous-artery', 'posterior-interosseous-artery'],
  'extensor-indicis': ['anterior-interosseous-artery', 'posterior-interosseous-artery'],
  'abductor-pollicis-brevis': via('by its superficial palmar branch', ['radial-artery']),
  'flexor-pollicis-brevis': via('by its superficial palmar branch', ['radial-artery']),
  'opponens-pollicis': via('by its superficial palmar branch', ['radial-artery']),
  'adductor-pollicis': ['deep-palmar-arch'],
  'abductor-digiti-minimi': ['ulnar-artery'],
  'flexor-digiti-minimi-brevis': ['ulnar-artery'],
  'opponens-digiti-minimi': ['ulnar-artery'],
  lumbricals: ['superficial-palmar-arch', 'deep-palmar-arch'],
  'dorsal-interossei': ['dorsal-metacarpal-arteries', 'palmar-metacarpal-arteries'],
  'palmar-interossei': ['palmar-metacarpal-arteries'],
  subclavius: ['superior-thoracic-artery'],
  deltoid: ['posterior-circumflex-humeral-artery', ['thoraco-acromial-artery', 'deltoid branch']],
  supraspinatus: ['suprascapular-artery'],
  infraspinatus: ['suprascapular-artery', 'circumflex-scapular-artery'],
  'teres-minor': ['posterior-circumflex-humeral-artery', 'circumflex-scapular-artery'],
  subscapularis: ['subscapular-artery'],
  'teres-major': ['posterior-circumflex-humeral-artery', 'thoracodorsal-artery'],
  'biceps-brachii': ['brachial-artery'],
  coracobrachialis: ['brachial-artery'],
  brachialis: ['brachial-artery'],
  'triceps-brachii': ['profunda-brachii-artery', ['posterior-circumflex-humeral-artery', 'long head']],
  'pectoralis-major': ['lateral-thoracic-artery', ['thoraco-acromial-artery', 'pectoral branch']],
  'pectoralis-minor': ['lateral-thoracic-artery'],
  'serratus-anterior': ['lateral-thoracic-artery'],
  trapezius: ['transverse-cervical-artery', 'suprascapular-artery'],
  'latissimus-dorsi': ['thoracodorsal-artery'],
  'levator-scapulae': ['transverse-cervical-artery', 'dorsal-scapular-artery'],
  'rhomboid-minor': ['dorsal-scapular-artery'],
  'rhomboid-major': ['dorsal-scapular-artery'],
}

// Muscles that start on the humerus have fewer entries: the humerus is not in the model yet.
const FRONT = ['humerus', 'medial epicondyle']
const BACK = ['humerus', 'lateral epicondyle']
const ORIGIN = {
  deltoid: ['clavicle', 'scapula'],
  supraspinatus: ['scapula'],
  infraspinatus: ['scapula'],
  'teres-minor': ['scapula'],
  subscapularis: ['scapula'],
  'teres-major': ['scapula'],
  'biceps-brachii': ['scapula'],
  coracobrachialis: [['scapula', 'coracoid process']],
  brachialis: ['humerus'],
  'triceps-brachii': [['scapula', 'long head'], ['humerus', 'lateral and medial heads']],
  'pectoralis-major': ['clavicle'],
  'palmaris-longus': [FRONT],
  'flexor-carpi-radialis': [FRONT],
  brachioradialis: [['humerus', 'ridge above the lateral epicondyle']],
  'extensor-carpi-radialis-longus': [['humerus', 'ridge above the lateral epicondyle']],
  'extensor-carpi-radialis-brevis': [BACK],
  'extensor-digitorum': [BACK],
  'extensor-digiti-minimi': [BACK],
  anconeus: [BACK],
  'flexor-carpi-ulnaris': [FRONT, 'ulna'],
  'pronator-teres': [FRONT, 'ulna'],
  'flexor-digitorum-superficialis': [FRONT, 'ulna', 'radius'],
  'flexor-digitorum-profundus': ['ulna', 'interosseous-membrane'],
  'flexor-pollicis-longus': ['radius', 'interosseous-membrane'],
  'pronator-quadratus': ['ulna'],
  'extensor-carpi-ulnaris': [BACK, 'ulna'],
  supinator: [BACK, 'ulna', 'annular-ligament'],
  'abductor-pollicis-longus': ['ulna', 'radius', 'interosseous-membrane'],
  'extensor-pollicis-brevis': ['radius', 'interosseous-membrane'],
  'extensor-pollicis-longus': ['ulna', 'interosseous-membrane'],
  'extensor-indicis': ['ulna', 'interosseous-membrane'],
  'abductor-pollicis-brevis': ['flexor-retinaculum', 'scaphoid', 'trapezium'],
  'flexor-pollicis-brevis': ['flexor-retinaculum', 'trapezium'],
  'opponens-pollicis': ['flexor-retinaculum', 'trapezium'],
  'adductor-pollicis': ['capitate', 'metacarpal-2', 'metacarpal-3'],
  'abductor-digiti-minimi': ['pisiform', 'pisohamate', 'flexor-carpi-ulnaris'],
  'flexor-digiti-minimi-brevis': ['hamate', 'flexor-retinaculum'],
  'opponens-digiti-minimi': ['hamate', 'flexor-retinaculum'],
  lumbricals: ['flexor-digitorum-profundus'],
  'dorsal-interossei': fingers('metacarpal', 1, 2, 3, 4, 5),
  'palmar-interossei': fingers('metacarpal', 2, 4, 5),
}

const INSERTION = {
  deltoid: [['humerus', 'deltoid tuberosity']],
  supraspinatus: [['humerus', 'greater tubercle']],
  infraspinatus: [['humerus', 'greater tubercle']],
  'teres-minor': [['humerus', 'greater tubercle']],
  subscapularis: [['humerus', 'lesser tubercle']],
  'teres-major': ['humerus'],
  'biceps-brachii': ['radius'],
  coracobrachialis: ['humerus'],
  brachialis: ['ulna'],
  'triceps-brachii': [['ulna', 'olecranon']],
  'pectoralis-major': ['humerus'],
  'pectoralis-minor': [['scapula', 'coracoid process']],
  subclavius: ['clavicle'],
  'serratus-anterior': ['scapula'],
  trapezius: ['clavicle', 'scapula'],
  'latissimus-dorsi': ['humerus'],
  'levator-scapulae': ['scapula'],
  'rhomboid-minor': ['scapula'],
  'rhomboid-major': ['scapula'],
  'palmaris-longus': ['flexor-retinaculum', 'palmar-aponeurosis'],
  'flexor-carpi-radialis': ['metacarpal-2', ['metacarpal-3', 'a slip']],
  'flexor-carpi-ulnaris': ['pisiform', ...via('through a ligament', ['hamate', 'metacarpal-5'])],
  'pronator-teres': ['radius'],
  'flexor-digitorum-superficialis': fingers('middle-phalanx', 2, 3, 4, 5),
  'flexor-digitorum-profundus': fingers('distal-phalanx', 2, 3, 4, 5),
  'flexor-pollicis-longus': ['distal-phalanx-1'],
  'pronator-quadratus': ['radius'],
  brachioradialis: ['radius'],
  'extensor-carpi-radialis-longus': ['metacarpal-2'],
  'extensor-carpi-radialis-brevis': ['metacarpal-3'],
  'extensor-digitorum': via(EXPANSION, [
    ...fingers('middle-phalanx', 2, 3, 4, 5),
    ...fingers('distal-phalanx', 2, 3, 4, 5),
  ]),
  'extensor-digiti-minimi': via(EXPANSION, ['middle-phalanx-5', 'distal-phalanx-5']),
  'extensor-carpi-ulnaris': ['metacarpal-5'],
  anconeus: ['ulna'],
  supinator: ['radius'],
  'abductor-pollicis-longus': ['metacarpal-1'],
  'extensor-pollicis-brevis': ['proximal-phalanx-1'],
  'extensor-pollicis-longus': ['distal-phalanx-1'],
  'extensor-indicis': via(EXPANSION, ['middle-phalanx-2', 'distal-phalanx-2']),
  'abductor-pollicis-brevis': ['proximal-phalanx-1'],
  'flexor-pollicis-brevis': ['proximal-phalanx-1'],
  'opponens-pollicis': ['metacarpal-1'],
  'adductor-pollicis': ['proximal-phalanx-1'],
  'abductor-digiti-minimi': ['proximal-phalanx-5'],
  'flexor-digiti-minimi-brevis': ['proximal-phalanx-5'],
  'opponens-digiti-minimi': ['metacarpal-5'],
  lumbricals: via(EXPANSION, [
    ...fingers('middle-phalanx', 2, 3, 4, 5),
    ...fingers('distal-phalanx', 2, 3, 4, 5),
  ]),
  'dorsal-interossei': fingers('proximal-phalanx', 2, 3, 4),
  'palmar-interossei': fingers('proximal-phalanx', 2, 4, 5),
}

// Which nerve or artery each one branches from.
export const NERVE_PARENT = {
  'anterior-interosseous-nerve': ['median-nerve'],
  'median-palmar-branch': ['median-nerve'],
  'median-digital-branches': ['median-nerve'],
  'deep-radial-nerve': ['radial-nerve'],
  'superficial-radial-nerve': ['radial-nerve'],
  'posterior-antebrachial-cutaneous': ['radial-nerve'],
  'posterior-interosseous-nerve': ['deep-radial-nerve'],
  'ulnar-palmar-branch': ['ulnar-nerve'],
  'ulnar-dorsal-branch': ['ulnar-nerve'],
  'ulnar-superficial-branch': ['ulnar-nerve'],
  'ulnar-deep-branch': ['ulnar-nerve'],
}
// Skin nerves of the arm that are branches of a main nerve.
const ARM_SKIN_NERVES = {
  'superior-lateral-brachial-cutaneous': ['axillary-nerve'],
  'inferior-lateral-brachial-cutaneous': ['radial-nerve'],
  'posterior-brachial-cutaneous': [['radial-nerve', 'in the axilla']],
}
// The brachial plexus, and nerves of the shoulder and arm. A list of its own: Injury mode follows NERVE_PARENT upwards,
// and must stop at the main nerves.
const PLEXUS = {
  'superior-trunk': [['plexus-roots', 'C5 and C6']],
  'middle-trunk': [['plexus-roots', 'C7']],
  'inferior-trunk': [['plexus-roots', 'C8 and T1']],
  'plexus-divisions': ['superior-trunk', 'middle-trunk', 'inferior-trunk'],
  'lateral-cord': [['plexus-divisions', 'the anterior ones of the superior and middle trunk']],
  'medial-cord': [['plexus-divisions', 'the anterior one of the inferior trunk']],
  'posterior-cord': [['plexus-divisions', 'the three posterior ones']],
  'dorsal-scapular-nerve': [['plexus-roots', 'C5']],
  'long-thoracic-nerve': [['plexus-roots', 'C5 to C7']],
  'suprascapular-nerve': ['superior-trunk'],
  'nerve-to-subclavius': ['superior-trunk'],
  ...Object.fromEntries(['upper-subscapular-nerve', 'thoracodorsal-nerve', 'lower-subscapular-nerve', 'axillary-nerve', 'radial-nerve'].map((n) => [n, ['posterior-cord']])),
  ...Object.fromEntries(['lateral-pectoral-nerve', 'musculocutaneous-nerve'].map((n) => [n, ['lateral-cord']])),
  ...Object.fromEntries(['medial-pectoral-nerve', 'medial-brachial-cutaneous', 'medial-antebrachial-cutaneous', 'ulnar-nerve'].map((n) => [n, ['medial-cord']])),
  'median-nerve': [['lateral-cord', 'its lateral root'], ['medial-cord', 'its medial root']],
  ...ARM_SKIN_NERVES,
  'lateral-antebrachial-cutaneous': [['musculocutaneous-nerve', 'its end']],
}
const ARTERY_PARENT = {
  'superior-thoracic-artery': ['axillary-artery'],
  'thoraco-acromial-artery': ['axillary-artery'],
  'lateral-thoracic-artery': ['axillary-artery'],
  'subscapular-artery': ['axillary-artery'],
  'anterior-circumflex-humeral-artery': ['axillary-artery'],
  'posterior-circumflex-humeral-artery': ['axillary-artery'],
  'circumflex-scapular-artery': ['subscapular-artery'],
  'thoracodorsal-artery': ['subscapular-artery'],
  'dorsal-scapular-artery': [['transverse-cervical-artery', 'or directly from the subclavian artery']],
  'brachial-artery': [['axillary-artery', 'it goes on under a new name']],
  'profunda-brachii-artery': ['brachial-artery'],
  'superior-ulnar-collateral-artery': ['brachial-artery'],
  'inferior-ulnar-collateral-artery': ['brachial-artery'],
  'middle-collateral-artery': ['profunda-brachii-artery'],
  'radial-collateral-artery': ['profunda-brachii-artery'],
  'radial-artery': ['brachial-artery'],
  'ulnar-artery': ['brachial-artery'],
  'common-interosseous-artery': ['ulnar-artery'],
  'anterior-interosseous-artery': ['common-interosseous-artery'],
  'posterior-interosseous-artery': ['common-interosseous-artery'],
  'recurrent-interosseous-artery': ['posterior-interosseous-artery'],
  'radial-recurrent-artery': ['radial-artery'],
  'ulnar-recurrent-arteries': ['ulnar-artery'],
  'palmar-carpal-arch': ['radial-artery', 'ulnar-artery'],
  'superficial-palmar-arch': [['ulnar-artery', 'mainly'], ['radial-artery', 'usually a small branch joins it']],
  'deep-palmar-arch': [['radial-artery', 'mainly'], ['ulnar-artery', 'its deep palmar branch joins it']],
  'common-palmar-digital-arteries': ['superficial-palmar-arch'],
  'proper-palmar-digital-arteries': ['common-palmar-digital-arteries'],
  'palmar-metacarpal-arteries': ['deep-palmar-arch'],
  'perforating-arteries': ['deep-palmar-arch'],
  'dorsal-carpal-arch': ['radial-artery', 'ulnar-artery', ['anterior-interosseous-artery', 'its end joins it']],
  'dorsal-metacarpal-arteries': ['dorsal-carpal-arch', ['radial-artery', 'the first one']],
  'dorsal-digital-arteries': ['dorsal-metacarpal-arteries'],
}

// Nerves and vessels that travel together.
const RUNS_WITH = {
  'axillary-nerve': ['posterior-circumflex-humeral-artery', 'posterior-circumflex-humeral-vein'],
  'radial-nerve': [['profunda-brachii-artery', 'in the radial groove'], ['radial-collateral-artery', 'lower in the arm']],
  'ulnar-nerve': [['superior-ulnar-collateral-artery', 'behind the medial epicondyle']],
  'median-nerve': [['brachial-artery', 'in the arm']],
  'thoracodorsal-nerve': ['thoracodorsal-artery'],
  'suprascapular-nerve': ['suprascapular-artery', 'suprascapular-vein'],
  'lateral-pectoral-nerve': ['thoraco-acromial-artery'],
  'accessory-nerve': [['transverse-cervical-artery', 'its superficial branch']],
  'brachial-veins': ['brachial-artery'],
  'suprascapular-vein': ['suprascapular-artery'],
  'circumflex-scapular-vein': ['circumflex-scapular-artery'],
}

const DRAINS_INTO = {
  ...Object.fromEntries(
    ['basilic-vein', 'brachial-veins', 'lateral-thoracic-vein', 'subscapular-vein', 'thoracodorsal-vein', 'anterior-circumflex-humeral-vein', 'posterior-circumflex-humeral-vein'].map((v) => [v, ['axillary-vein']]),
  ),
  'circumflex-scapular-vein': ['subscapular-vein'],
  'radial-veins': ['brachial-veins'],
  'ulnar-veins': ['brachial-veins'],
  'cephalic-vein': ['axillary-vein', ['median-cubital-vein', 'part of its blood']],
  'median-cubital-vein': ['basilic-vein'],
  'median-antebrachial-vein': ['median-cubital-vein', ['basilic-vein', 'in some people']],
  'anterior-interosseous-veins': ['ulnar-veins', 'radial-veins'],
  'posterior-interosseous-veins': ['ulnar-veins', 'radial-veins'],
  'dorsal-venous-network': [['cephalic-vein', 'lateral side'], ['basilic-vein', 'medial side']],
  'palmar-venous-network': ['intercapitular-veins', 'median-antebrachial-vein'],
  'intercapitular-veins': ['dorsal-venous-network'],
  'superficial-venous-arch': ['intercapitular-veins', 'ulnar-veins', 'median-antebrachial-vein'],
  'deep-venous-arch': [['radial-veins', 'mainly'], 'ulnar-veins'],
  'palmar-digital-veins': ['superficial-venous-arch', 'dorsal-venous-network'],
}

// Borders vary between people.
export const FEELING = {
  'median-palmar-branch': [['skin-palm', 'centre and lateral side']],
  'median-digital-branches': [
    ['skin-thumb', 'palm side'],
    ...via('palm side and back of the tip', ['skin-index', 'skin-middle']),
    ['skin-ring', 'lateral half'],
  ],
  'superficial-radial-nerve': [
    ['skin-back-of-hand', 'lateral side'],
    ...via('back', ['skin-thumb', 'skin-index', 'skin-middle']),
  ],
  'ulnar-palmar-branch': [['skin-palm', 'medial side']],
  'ulnar-dorsal-branch': [
    ['skin-back-of-hand', 'medial side'],
    ['skin-little', 'back'],
    ['skin-ring', 'back, medial half'],
  ],
  'ulnar-superficial-branch': [['skin-little', 'palm side'], ['skin-ring', 'palm side, medial half']],
  'lateral-antebrachial-cutaneous': via('lateral side', ['skin-forearm-front', 'skin-forearm-back']),
  'medial-antebrachial-cutaneous': [...via('medial side', ['skin-forearm-front', 'skin-forearm-back']), ['skin-arm-front', 'over the biceps']],
  'posterior-antebrachial-cutaneous': [['skin-forearm-back', 'strip down the middle']],
  'superior-lateral-brachial-cutaneous': [['skin-shoulder', 'lower part'], ...via('lateral side, upper half', ['skin-arm-front', 'skin-arm-back'])],
  'inferior-lateral-brachial-cutaneous': via('lateral side, lower half', ['skin-arm-front', 'skin-arm-back']),
  'posterior-brachial-cutaneous': [['skin-arm-back', 'down to the olecranon']],
  'medial-brachial-cutaneous': [...via('medial side, lower part', ['skin-arm-front', 'skin-arm-back']), ['skin-armpit', 'a part']],
}

const PHALANGES = PARTS.filter((p) => p.id.includes('phalanx')).map((p) => p.id)
const ATTACHES_TO = {
  'flexor-retinaculum': ['scaphoid', 'trapezium', 'pisiform', 'hamate'],
  'extensor-retinaculum': ['radius', 'ulna'],
  'palmar-aponeurosis': ['flexor-retinaculum', ...fingers('proximal-phalanx', 2, 3, 4, 5)],
  'fibrous-digital-sheaths': PHALANGES,
  'extensor-hoods': [
    ...via('its tendon spreads into it', ['extensor-digitorum', 'extensor-indicis', 'extensor-digiti-minimi']),
    ...via('joins its side', ['lumbricals', 'dorsal-interossei', 'palmar-interossei']),
    'lateral-bands',
    ...via('covers its head', fingers('metacarpal', 2, 3, 4, 5)),
    ...via('covers it', fingers('proximal-phalanx', 2, 3, 4, 5)),
  ],
  'lateral-bands': [
    ...fingers('distal-phalanx', 2, 3, 4, 5),
    ...via('pulls on them', ['lumbricals', 'dorsal-interossei', 'palmar-interossei']),
    ['extensor-indicis', 'pulls on them, index finger'],
  ],
  'interosseous-membrane': ['radius', 'ulna'],
  'annular-ligament': ['ulna', ['radius', 'goes around its head']],
  'shoulder-capsule': ['scapula', 'humerus'],
  'glenoid-labrum': ['scapula', ['biceps-brachii', 'its long tendon grows into it']],
  'glenohumeral-ligaments': ['scapula', 'humerus'],
  'coracohumeral-ligament': ['scapula', 'humerus'],
  'transverse-humeral-ligament': ['humerus'],
  'coraco-acromial-ligament': ['scapula'],
  'superior-transverse-scapular': ['scapula'],
  'inferior-transverse-scapular': ['scapula'],
  'quadrate-ligament': ['radius', 'ulna'],
  'oblique-cord': ['ulna', 'radius'],
  'acromioclavicular-ligament': ['scapula', 'clavicle'],
  'coracoclavicular-ligament': ['scapula', 'clavicle'],
  'sternoclavicular-ligaments': ['clavicle'],
  'sternoclavicular-disc': ['sternoclavicular-ligaments', 'interclavicular-ligament'],
  'costoclavicular-ligament': ['clavicle'],
  'interclavicular-ligament': ['clavicle'],
  'elbow-capsule': ['humerus', 'ulna', 'annular-ligament'],
  'ulnar-collateral-elbow': ['humerus', 'ulna'],
  'radial-collateral-elbow': ['humerus', 'annular-ligament'],
  'tfcc-disc': ['radius', 'ulna'],
  'radial-collateral-wrist': ['radius', 'scaphoid'],
  'ulnar-collateral-wrist': ['ulna', 'triquetrum'],
  'dorsal-radiocarpal': ['radius', 'scaphoid', 'triquetrum'],
  'palmar-radiocarpal': ['radius', 'scaphoid', 'lunate', 'capitate'],
  'palmar-ulnocarpal': ['ulna', 'tfcc-disc', 'lunate', 'triquetrum', 'capitate'],
  scapholunate: ['scaphoid', 'lunate'],
  lunotriquetral: ['lunate', 'triquetrum'],
  'radiate-carpal': ['capitate'],
  pisohamate: ['pisiform', 'hamate'],
  pisometacarpal: ['pisiform', 'metacarpal-5'],
  'deep-transverse-metacarpal': fingers('metacarpal', 2, 3, 4, 5),
  'mcp-collateral': [...fingers('metacarpal', 1, 2, 3, 4, 5), ...fingers('proximal-phalanx', 1, 2, 3, 4, 5)],
  'ip-collateral': PHALANGES,
}

// A bursa holds nothing together, it lies between parts that rub.
// The skin of the shoulder and arm, and what is right under it.
const LIES_OVER = {
  'skin-shoulder': ['deltoid', ['cephalic-vein', 'at its front edge']],
  'skin-armpit': ['axillary-artery', 'axillary-vein'],
  'skin-arm-front': ['biceps-brachii', 'cephalic-vein', ['basilic-vein', 'lower half']],
  'skin-arm-back': ['triceps-brachii'],
  'skin-chest': ['clavicle', 'pectoralis-major'],
  'skin-shoulder-blade': [['scapula', 'its spine is right under the skin'], 'trapezius', 'latissimus-dorsi', 'infraspinatus'],
}

const LIES_BETWEEN = {
  'subacromial-bursa': [
    ['scapula', 'above it: the acromion'],
    ['coraco-acromial-ligament', 'above it'],
    ['deltoid', 'above it'],
    ['supraspinatus', 'below it: its tendon'],
    ['shoulder-capsule', 'below it'],
  ],
}

// Each joint is written once.
const MEETS = {
  scapula: ['clavicle', 'humerus'],
  humerus: ['radius', 'ulna'],
  radius: ['ulna', 'scaphoid', 'lunate'],
  scaphoid: ['lunate', 'capitate', 'trapezium', 'trapezoid'],
  lunate: ['triquetrum', 'capitate'],
  triquetrum: ['hamate', 'pisiform'],
  trapezium: ['trapezoid', 'metacarpal-1', 'metacarpal-2'],
  trapezoid: ['capitate', 'metacarpal-2'],
  capitate: ['hamate', 'metacarpal-3'],
  hamate: ['metacarpal-4', 'metacarpal-5'],
  'metacarpal-1': ['proximal-phalanx-1'],
  'metacarpal-2': ['metacarpal-3', 'proximal-phalanx-2'],
  'metacarpal-3': ['metacarpal-4', 'proximal-phalanx-3'],
  'metacarpal-4': ['metacarpal-5', 'proximal-phalanx-4'],
  'metacarpal-5': ['proximal-phalanx-5'],
  'proximal-phalanx-1': ['distal-phalanx-1'],
  ...Object.fromEntries([2, 3, 4, 5].map((n) => [`proximal-phalanx-${n}`, [`middle-phalanx-${n}`]])),
  ...Object.fromEntries([2, 3, 4, 5].map((n) => [`middle-phalanx-${n}`, [`distal-phalanx-${n}`]])),
}

const entries = (map) =>
  Object.entries(map).flatMap(([from, list]) =>
    list.map((entry) => (Array.isArray(entry) ? { from, to: entry[0], note: entry[1] } : { from, to: entry })),
  )

// A main nerve also supplies what its branches supply: median nerve, through the anterior interosseous nerve.
function withParentNerves(links, nerveEnd, parents = NERVE_PARENT) {
  const all = [...links]
  for (const link of links) {
    let branch = link[nerveEnd]
    while (parents[branch]) {
      const [parent] = [parents[branch][0]].flat()
      const up = { ...link, [nerveEnd]: parent, note: `by: ${partById.get(link[nerveEnd]).name}` }
      if (!all.some((l) => l.from === up.from && l.to === up.to)) all.push(up)
      branch = parent
    }
  }
  return all
}

// A list of this file with that of each region. A part can be in more than one.
const all = (name, own = {}) => [own, chest[name], abdomen[name], back[name], pelvis[name]].flatMap((map) => entries(map ?? {}))

// forward: the heading when looking from the first part. back: from the second part.
const KINDS = [
  { links: withParentNerves(entries(NERVE_SUPPLY), 'to'), forward: 'Nerve supply', back: 'Muscles it supplies' },
  { links: withParentNerves(entries(FEELING), 'from', { ...NERVE_PARENT, ...ARM_SKIN_NERVES }), forward: 'Skin it feels', back: 'Nerves for sensation' },
  { links: all('FEELS'), forward: 'Skin it feels', back: 'Nerves for sensation' },
  { links: all('BLOOD_SUPPLY', BLOOD_SUPPLY), forward: 'Blood supply', back: 'Muscles it feeds' },
  { links: entries(NERVE_PARENT), forward: 'Comes from', back: 'Branches' },
  { links: all('NERVE_PARENT', PLEXUS), forward: 'Comes from', back: 'Branches' },
  { links: all('ARTERY_PARENT', ARTERY_PARENT), forward: 'Comes from', back: 'Branches' },
  { links: all('RUNS_WITH', RUNS_WITH), forward: 'Runs with', back: 'Runs with' },
  { links: all('DRAINS_INTO', DRAINS_INTO), forward: 'Drains into', back: 'Collects from' },
  { links: all('ORIGIN', ORIGIN), forward: 'Starts on (origin)', back: 'Muscles that start here' },
  { links: all('INSERTION', INSERTION), forward: 'Ends on (insertion)', back: 'Muscles that end here' },
  { links: all('ATTACHES_TO', ATTACHES_TO), forward: 'Attaches to', back: 'Ligaments and bands' },
  { links: all('LIES_OVER', LIES_OVER), forward: 'Lies over', back: 'Skin over it' },
  { links: entries(LIES_BETWEEN), forward: 'Lies between', back: 'Bursa beside it' },
  { links: all('MEETS', MEETS), forward: 'Meets at a joint', back: 'Meets at a joint' },
  { links: all('SENDS_BLOOD'), forward: 'Sends blood to', back: 'Receives blood from' },
  { links: all('PASSES_ON'), forward: 'Passes on to', back: 'Comes from' },
  { links: all('BRINGS_AIR'), forward: 'Brings air to', back: 'Air comes from' },
  { links: all('SENDS_LYMPH'), forward: 'Sends lymph to', back: 'Lymph comes from' },
  { links: all('GUARDS'), forward: 'Lies between', back: 'Its valves' },
  { links: all('HOLDS'), forward: 'Holds', back: 'Held by' },
  { links: all('INSIDE'), forward: 'Lies in', back: 'Inside it' },
  { links: all('ORGAN_BLOOD'), forward: 'Blood supply', back: 'Organs it feeds' },
  { links: all('ORGAN_NERVES'), forward: 'Nerve supply', back: 'Organs it supplies' },
  { links: all('NEXT_TO'), forward: 'Next to', back: 'Next to' },
]

// Returns [{ title, items: [{ id, note }] }] for one part. For a head of a muscle: those of the whole muscle.
export function relatedTo(partId) {
  const id = wholeOf(partId)
  const groups = new Map()
  const add = (title, other, note) => groups.set(title, [...(groups.get(title) ?? []), { id: other, note }])
  for (const { links, forward, back } of KINDS) {
    for (const { from, to, note } of links) {
      if (from === id) add(forward, to, note)
      if (to === id) add(back, from, note)
    }
  }
  return [...groups].map(([title, items]) => ({ title, items }))
}

export const relatedIds = (id) => new Set(relatedTo(id).flatMap((g) => g.items.map((i) => i.id)))
