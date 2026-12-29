import { PARTS } from './parts.js'
import { ABDOMEN_TOPICS } from './abdomen-topics.js'
import { BACK_TOPICS } from './back-topics.js'
import { PELVIS_TOPICS } from './pelvis-topics.js'
import { group, joint, nerve, space, vessels } from './topic-kinds.js'

// The topics of Isolate mode that are not organs (those of the abdomen and back are in abdomen-topics.js and back-topics.js): groups of muscles, nerves, joints, spaces and vessels.
// They have the same fields as the organs, which are explained in organs.js, and a `kind` from the list there.
// The page of a topic is `organ-<id>` in notes/book/topic-pages.js, its tour in topic-tours.js, its questions in topic-questions.js.

const bones = (...groups) => PARTS.filter((p) => p.layer === 'bones' && groups.some((g) => p.id === g || p.id.startsWith(`${g}-`))).map((p) => p.id)
const FOREARM = ['radius', 'ulna']
const CARPALS = ['scaphoid', 'lunate', 'triquetrum', 'pisiform', 'trapezium', 'trapezoid', 'capitate', 'hamate']
const HAND = [...CARPALS, ...bones('metacarpal', 'proximal', 'middle', 'distal')]
const RIBS = Array.from({ length: 12 }, (_, i) => `rib-${i + 1}`)
const VERTEBRAE = Array.from({ length: 12 }, (_, i) => `vertebra-t${i + 1}`)
const CAGE = [...RIBS, 'costal-cartilages', 'manubrium', 'sternum-body', 'xiphoid', ...VERTEBRAE]

const MUSCLES = [
  group({
    id: 'rotator-cuff',
    name: 'Rotator cuff',
    also: ['SITS muscles', 'cuff of the shoulder'],
    regions: ['left-upper-arm'],
    muscles: ['supraspinatus', 'infraspinatus', 'teres-minor', 'subscapularis'],
    nerves: ['suprascapular-nerve', 'axillary-nerve', 'upper-subscapular-nerve', 'lower-subscapular-nerve'],
    bones: ['scapula', 'clavicle', 'humerus'],
    side: 'back',
    injuries: ['rotator-cuff-tear', 'painful-arc', 'greater-tubercle', 'suprascapular'],
  }),
  group({
    id: 'scapular-movers',
    name: 'Scapular movers',
    also: ['muscles of the scapula', 'muscles that move the shoulder blade', 'scapulothoracic'],
    regions: ['left-upper-arm', 'chest'],
    place: ['left-upper-arm'],
    muscles: ['trapezius', 'levator-scapulae', 'rhomboid-minor', 'rhomboid-major', 'serratus-anterior', 'pectoralis-minor'],
    nerves: ['accessory-nerve', 'dorsal-scapular-nerve', 'long-thoracic-nerve', 'medial-pectoral-nerve'],
    bones: ['scapula', 'clavicle', ...CAGE],
    side: 'back',
    injuries: ['long-thoracic', 'accessory', 'dorsal-scapular'],
  }),
  group({
    id: 'arm-muscles',
    name: 'Arm: anterior and posterior compartment',
    short: 'arm muscles',
    also: ['muscles of the upper arm', 'flexors and extensors of the elbow'],
    regions: ['left-upper-arm', 'left-hand'],
    place: ['left-upper-arm'],
    muscles: ['biceps-brachii', 'brachialis', 'coracobrachialis', 'triceps-brachii', 'anconeus'],
    nerves: ['musculocutaneous-nerve', 'radial-nerve'],
    bones: ['scapula', 'humerus', ...FOREARM],
    trim: [
      { parts: ['musculocutaneous-nerve', 'radial-nerve'], box: [[0, 400], [1040, 1400], [-100, 300]] },
      { parts: FOREARM, box: [[0, 400], [960, 1400], [-100, 300]] },
    ],
    side: 'palm',
    injuries: ['biceps-long-head', 'biceps-tendinitis', 'musculocutaneous', 'radial-axilla', 'olecranon'],
  }),
  group({
    id: 'forearm-anterior',
    name: 'Forearm: anterior compartment',
    short: 'forearm muscles',
    also: ['flexors of the forearm', 'flexor-pronator muscles', 'common flexor origin'],
    regions: ['left-upper-arm', 'left-hand'],
    place: ['left-hand'],
    muscles: [
      'pronator-teres', 'flexor-carpi-radialis', 'palmaris-longus', 'flexor-carpi-ulnaris', 'flexor-digitorum-superficialis',
      'flexor-digitorum-profundus', 'flexor-pollicis-longus', 'pronator-quadratus',
    ],
    nerves: ['median-nerve', 'anterior-interosseous-nerve', 'ulnar-nerve'],
    bones: ['humerus', ...FOREARM, ...HAND],
    trim: [{ parts: ['humerus', 'median-nerve', 'ulnar-nerve'], box: [[0, 400], [600, 1130], [-100, 300]] }],
    side: 'palm',
    injuries: ['jersey-finger', 'finger-flexors-cut', 'thumb-flexor-cut', 'golfers-elbow', 'median-elbow', 'median-anterior-interosseous', 'ulnar-elbow'],
  }),
  group({
    id: 'forearm-posterior',
    name: 'Forearm: posterior compartment',
    short: 'forearm muscles',
    also: ['extensors of the forearm', 'extensor-supinator muscles', 'common extensor origin', 'outcropping muscles'],
    regions: ['left-upper-arm', 'left-hand'],
    place: ['left-hand'],
    muscles: [
      'brachioradialis', 'extensor-carpi-radialis-longus', 'extensor-carpi-radialis-brevis', 'extensor-digitorum', 'extensor-digiti-minimi',
      'extensor-carpi-ulnaris', 'anconeus', 'supinator', 'abductor-pollicis-longus', 'extensor-pollicis-brevis', 'extensor-pollicis-longus', 'extensor-indicis',
    ],
    nerves: ['radial-nerve', 'deep-radial-nerve', 'posterior-interosseous-nerve'],
    bones: ['humerus', ...FOREARM, ...HAND],
    trim: [{ parts: ['humerus', 'radial-nerve'], box: [[0, 400], [600, 1130], [-100, 300]] }],
    side: 'back',
    injuries: ['tennis-elbow', 'de-quervain', 'thumb-extensor-rupture', 'extensor-cut', 'mallet-finger', 'boutonniere', 'radial-arm', 'radial-posterior-interosseous'],
  }),
  group({
    id: 'thenar-muscles',
    name: 'Thenar muscles and adductor pollicis',
    short: 'thenar muscles',
    also: ['ball of the thumb', 'thumb pad muscles', 'intrinsic muscles of the thumb'],
    regions: ['left-hand'],
    muscles: ['abductor-pollicis-brevis', 'flexor-pollicis-brevis', 'opponens-pollicis', 'adductor-pollicis'],
    nerves: ['median-nerve', 'median-digital-branches', 'ulnar-deep-branch'],
    bones: HAND,
    trim: [{ parts: ['median-nerve'], box: [[0, 400], [600, 835], [-100, 300]] }],
    side: 'palm',
    injuries: ['median-recurrent', 'median-carpal-tunnel', 'median-forearm', 'ulnar-deep', 'bennett'],
  }),
  group({
    id: 'small-hand-muscles',
    name: 'Hypothenar muscles, lumbricals and interossei',
    short: 'small hand muscles',
    also: ['intrinsic muscles of the hand', 'little finger pad muscles', 'interosseous muscles'],
    regions: ['left-hand'],
    muscles: ['abductor-digiti-minimi', 'flexor-digiti-minimi-brevis', 'opponens-digiti-minimi', 'lumbricals', 'dorsal-interossei', 'palmar-interossei'],
    nerves: ['ulnar-deep-branch', 'median-digital-branches'],
    bones: HAND,
    side: 'palm',
    injuries: ['ulnar-wrist', 'ulnar-deep', 'both-wrist', 'hook-of-hamate'],
  }),
  group({
    id: 'respiration',
    name: 'Muscles of respiration',
    also: ['breathing muscles', 'respiratory muscles', 'muscles of the thoracic wall'],
    regions: ['chest'],
    muscles: [
      'diaphragm', 'external-intercostals', 'internal-intercostals', 'innermost-intercostals', 'transversus-thoracis', 'levatores-costarum',
      'serratus-posterior-superior', 'serratus-posterior-inferior',
    ],
    nerves: ['phrenic-nerves', 'intercostal-nerves'],
    bones: CAGE,
    side: 'palm',
    injuries: ['diaphragm-paralysis', 'diaphragm-rupture', 'flail-chest'],
  }),
]

const ARM_AND_HAND = ['left-upper-arm', 'left-hand']
const PLEXUS = [
  'plexus-roots', 'superior-trunk', 'middle-trunk', 'inferior-trunk', 'plexus-divisions', 'lateral-cord', 'medial-cord', 'posterior-cord',
  'dorsal-scapular-nerve', 'long-thoracic-nerve', 'suprascapular-nerve', 'nerve-to-subclavius',
  'lateral-pectoral-nerve', 'medial-pectoral-nerve', 'upper-subscapular-nerve', 'thoracodorsal-nerve', 'lower-subscapular-nerve',
  'medial-brachial-cutaneous', 'medial-antebrachial-cutaneous', 'musculocutaneous-nerve', 'axillary-nerve', 'radial-nerve', 'median-nerve', 'ulnar-nerve',
]
const NERVES = [
  {
    kind: 'nerves',
    id: 'brachial-plexus',
    name: 'Brachial plexus',
    also: ['plexus', 'roots trunks divisions cords branches', 'nerves of the arm'],
    regions: ['left-upper-arm'],
    parts: [...PLEXUS, 'axillary-artery'],
    about: [...PLEXUS.slice(0, 19)],
    bare: [...PLEXUS, 'axillary-artery'],
    bones: ['clavicle', 'scapula', 'humerus'],
    // Only the start of the long nerves. Each has a topic of its own.
    trim: [{ parts: ['median-nerve', 'ulnar-nerve', 'radial-nerve', 'musculocutaneous-nerve', 'medial-antebrachial-cutaneous', 'medial-brachial-cutaneous', 'humerus'], box: [[0, 400], [1230, 1500], [-100, 300]] }],
    side: 'palm',
    injuries: ['plexus-upper', 'plexus-lower', 'plexus-total', 'thoracic-outlet', 'long-thoracic', 'suprascapular', 'dorsal-scapular', 'thoracodorsal'],
    cases: [],
  },
  nerve({
    id: 'median',
    name: 'Median nerve',
    also: ['LOAF muscles', 'nerve of the carpal tunnel'],
    regions: ARM_AND_HAND,
    nerves: ['median-nerve', 'anterior-interosseous-nerve', 'median-palmar-branch', 'median-digital-branches'],
    bones: ['humerus', ...FOREARM, ...HAND],
    injuries: ['median-elbow', 'median-anterior-interosseous', 'median-forearm', 'median-carpal-tunnel', 'median-recurrent', 'median-digital', 'median-palmar', 'both-elbow', 'both-wrist'],
  }),
  nerve({
    id: 'ulnar',
    name: 'Ulnar nerve',
    also: ['funny bone', 'nerve of fine movements'],
    regions: ARM_AND_HAND,
    nerves: ['ulnar-nerve', 'ulnar-palmar-branch', 'ulnar-dorsal-branch', 'ulnar-superficial-branch', 'ulnar-deep-branch'],
    bones: ['humerus', ...FOREARM, ...HAND],
    injuries: ['ulnar-elbow', 'ulnar-forearm', 'ulnar-wrist', 'ulnar-deep', 'ulnar-superficial', 'ulnar-dorsal', 'both-elbow', 'both-wrist'],
  }),
  nerve({
    id: 'radial',
    name: 'Radial nerve',
    also: ['wrist drop', 'nerve of the extensors'],
    regions: ARM_AND_HAND,
    nerves: ['radial-nerve', 'posterior-brachial-cutaneous', 'inferior-lateral-brachial-cutaneous', 'posterior-antebrachial-cutaneous', 'superficial-radial-nerve', 'deep-radial-nerve', 'posterior-interosseous-nerve'],
    bones: ['humerus', ...FOREARM, ...HAND],
    side: 'back',
    injuries: ['radial-axilla', 'radial-arm', 'radial-deep', 'radial-posterior-interosseous', 'radial-superficial', 'skin-posterior'],
  }),
  nerve({
    id: 'axillary',
    name: 'Axillary nerve',
    also: ['circumflex nerve', 'sergeant’s patch', 'regimental badge'],
    regions: ['left-upper-arm'],
    nerves: ['axillary-nerve', 'superior-lateral-brachial-cutaneous'],
    bones: ['scapula', 'humerus'],
    side: 'back',
    injuries: ['axillary'],
  }),
  nerve({
    id: 'musculocutaneous',
    name: 'Musculocutaneous nerve',
    also: ['BBC nerve', 'nerve of the biceps'],
    regions: ARM_AND_HAND,
    place: ['left-upper-arm'],
    nerves: ['musculocutaneous-nerve', 'lateral-antebrachial-cutaneous'],
    bones: ['scapula', 'humerus', ...FOREARM],
    injuries: ['musculocutaneous', 'skin-lateral'],
  }),
]

const WRIST_LIGAMENTS = ['palmar-radiocarpal', 'dorsal-radiocarpal', 'palmar-ulnocarpal', 'radial-collateral-wrist', 'ulnar-collateral-wrist']
const CARPAL_LIGAMENTS = ['radiate-carpal', 'scapholunate', 'lunotriquetral', 'pisohamate', 'pisometacarpal']
const NEAR_ELBOW = [{ parts: ['humerus', 'radius', 'ulna'], box: [[0, 400], [955, 1150], [-100, 300]] }]
const JOINTS = [
  joint({
    id: 'glenohumeral-joint',
    name: 'Glenohumeral joint',
    short: 'Shoulder joint',
    also: ['shoulder joint', 'ball and socket'],
    regions: ['left-upper-arm'],
    parts: ['scapula', 'humerus', 'glenoid-labrum', 'shoulder-capsule', 'glenohumeral-ligaments', 'coracohumeral-ligament', 'transverse-humeral-ligament', 'coraco-acromial-ligament', 'subacromial-bursa'],
    trim: [{ parts: ['humerus'], box: [[0, 400], [1225, 1500], [-100, 300]] }],
    through: ['shoulder-capsule', 'glenohumeral-ligaments', 'coracohumeral-ligament', 'subacromial-bursa'],
    injuries: ['shoulder-dislocation', 'shoulder-dislocation-back', 'labrum-tear', 'frozen-shoulder', 'painful-arc', 'surgical-neck', 'greater-tubercle'],
  }),
  joint({
    id: 'elbow-joint',
    name: 'Elbow joint',
    also: ['hinge joint', 'humero-ulnar', 'humeroradial', 'proximal radio-ulnar joint', 'carrying angle'],
    regions: ARM_AND_HAND,
    parts: ['humerus', 'ulna', 'radius', 'elbow-capsule', 'ulnar-collateral-elbow', 'radial-collateral-elbow', 'annular-ligament', 'quadrate-ligament'],
    trim: NEAR_ELBOW,
    through: ['elbow-capsule'],
    injuries: ['elbow-dislocation', 'elbow-ucl', 'pulled-elbow', 'radial-head', 'olecranon', 'supracondylar', 'medial-epicondyle'],
  }),
  joint({
    id: 'wrist-joint',
    name: 'Wrist joint',
    short: 'Radiocarpal joint',
    also: ['radiocarpal joint', 'TFCC', 'midcarpal joint'],
    regions: ['left-hand'],
    parts: ['radius', 'ulna', 'tfcc-disc', ...CARPALS, ...WRIST_LIGAMENTS],
    trim: [{ parts: ['radius', 'ulna'], box: [[0, 400], [700, 885], [-100, 300]] }],
    through: WRIST_LIGAMENTS,
    words: ['Hide ligaments', 'Show ligaments'],
    injuries: ['colles', 'smith', 'tfcc-tear', 'galeazzi', 'lunate-dislocation'],
  }),
  joint({
    id: 'carpal-bones',
    name: 'Carpal bones',
    also: ['carpus', 'wrist bones', 'proximal row', 'distal row'],
    regions: ['left-hand'],
    parts: [...CARPALS, ...CARPAL_LIGAMENTS],
    bones: ['radius', 'ulna', ...HAND.filter((id) => id.startsWith('metacarpal'))],
    trim: [{ parts: ['radius', 'ulna'], box: [[0, 400], [700, 885], [-100, 300]] }],
    through: CARPAL_LIGAMENTS,
    words: ['Hide ligaments', 'Show ligaments'],
    injuries: ['scaphoid', 'scapholunate-tear', 'lunate-dislocation', 'hook-of-hamate'],
  }),
  joint({
    id: 'thoracic-cage',
    name: 'Thoracic cage',
    short: 'Rib cage',
    also: ['rib cage', 'ribs', 'sternum', 'true ribs', 'false ribs', 'floating ribs'],
    regions: ['chest'],
    parts: [...RIBS, 'costal-cartilages', 'manubrium', 'sternum-body', 'xiphoid', ...VERTEBRAE, 'intervertebral-discs', 'rib-head-ligaments', 'costotransverse-ligaments'],
    bones: ['clavicle', 'scapula'],
    inside: undefined,
    injuries: ['rib-fracture', 'flail-chest', 'first-rib-fracture', 'lower-ribs-fracture', 'rib-separation', 'sternum-fracture', 'thoracic-compression'],
  }),
]

const LEFT = [[0, 400], [0, 1500], [-300, 400]]
const cut = (parts, bottom, top) => ({ parts, box: [[0, 400], [bottom, top], [-300, 400]] })
const SIDE_OF_CHEST = [[30, 200], [1105, 1290], [-60, 210]]
const SPACES = [
  space({
    id: 'axilla',
    name: 'Axilla',
    short: 'Armpit',
    also: ['armpit', 'walls of the axilla', 'axillary sheath', 'distribution center'],
    regions: ['left-upper-arm', 'chest'],
    place: ['left-upper-arm'],
    walls: ['pectoralis-major', 'pectoralis-minor', 'subscapularis', 'teres-major', 'latissimus-dorsi', 'serratus-anterior'],
    contents: [
      'axillary-artery', 'superior-thoracic-artery', 'thoraco-acromial-artery', 'lateral-thoracic-artery', 'subscapular-artery', 'thoracodorsal-artery',
      'circumflex-scapular-artery', 'anterior-circumflex-humeral-artery', 'posterior-circumflex-humeral-artery', 'axillary-vein',
      'lateral-cord', 'medial-cord', 'posterior-cord', 'musculocutaneous-nerve', 'axillary-nerve', 'radial-nerve', 'median-nerve', 'ulnar-nerve',
      'long-thoracic-nerve', 'thoracodorsal-nerve', 'axillary-nodes',
    ],
    bones: ['clavicle', 'scapula', 'humerus', 'rib-1', 'rib-2', 'rib-3', 'rib-4'],
    trim: [
      { parts: ['pectoralis-major', 'pectoralis-minor', 'serratus-anterior', 'axillary-nodes', 'clavicle', 'scapula', 'rib-1', 'rib-2', 'rib-3', 'rib-4'], box: LEFT },
      { parts: ['latissimus-dorsi'], box: [[70, 400], [1150, 1500], [-300, 400]] },
      cut(['musculocutaneous-nerve', 'radial-nerve', 'median-nerve', 'ulnar-nerve', 'humerus'], 1150, 1500),
      cut(['long-thoracic-nerve'], 1000, 1370),
    ],
    injuries: ['axillary-artery-high', 'axillary-artery-low', 'radial-axilla', 'plexus-total', 'long-thoracic', 'thoracodorsal'],
    cases: ['case-red-streaks', 'case-heavy-arm', 'case-blue-node', 'case-crutches', 'case-climber', 'case-slow-blockage'],
  }),
  space({
    id: 'quadrangular-space',
    name: 'Quadrangular and triangular spaces',
    short: 'Gaps behind the axilla',
    also: ['quadrilateral space', 'triangular interval', 'triangular space', 'gateways of the posterior scapular region'],
    regions: ['left-upper-arm'],
    walls: ['teres-minor', 'teres-major', 'triceps-brachii', 'humerus', 'subscapularis'],
    contents: ['axillary-nerve', 'posterior-circumflex-humeral-artery', 'circumflex-scapular-artery', 'radial-nerve', 'profunda-brachii-artery'],
    bones: ['scapula'],
    trim: [cut(['radial-nerve', 'humerus', 'triceps-brachii', 'profunda-brachii-artery'], 1130, 1500)],
    side: 'back',
    injuries: ['axillary', 'surgical-neck', 'humeral-shaft', 'radial-arm'],
    cases: ['case-surgical-neck', 'case-before-reduction', 'case-arm-wrestle'],
  }),
  space({
    id: 'cubital-fossa',
    name: 'Cubital fossa',
    short: 'Front of the elbow',
    also: ['elbow pit', 'crook of the elbow', 'antecubital fossa', 'venipuncture'],
    regions: ARM_AND_HAND,
    walls: ['pronator-teres', 'brachioradialis', 'brachialis', 'supinator'],
    contents: [
      'biceps-brachii', 'brachial-artery', 'radial-artery', 'ulnar-artery', 'median-nerve', 'radial-nerve', 'deep-radial-nerve', 'superficial-radial-nerve',
      'median-cubital-vein', 'cephalic-vein', 'basilic-vein', 'lateral-antebrachial-cutaneous', 'medial-antebrachial-cutaneous',
    ],
    bones: ['humerus', ...FOREARM],
    trim: [
      cut([
        'brachioradialis', 'brachialis', 'biceps-brachii', 'brachial-artery', 'radial-artery', 'ulnar-artery', 'median-nerve', 'radial-nerve', 'deep-radial-nerve', 'superficial-radial-nerve',
        'cephalic-vein', 'basilic-vein', 'lateral-antebrachial-cutaneous', 'medial-antebrachial-cutaneous', 'pronator-teres', 'humerus', ...FOREARM,
      ], 930, 1150),
    ],
    injuries: ['brachial-artery-injury', 'supracondylar', 'median-elbow', 'radial-deep'],
    cases: ['case-blood-sample', 'case-elbow-fracture-child', 'case-monkey-bars', 'case-biceps-reflex', 'case-pronator'],
  }),
  space({
    id: 'carpal-tunnel',
    name: 'Carpal tunnel',
    also: ['carpal canal', 'transverse carpal ligament', 'flexor retinaculum', 'CTS'],
    regions: ['left-hand'],
    walls: ['flexor-retinaculum', ...CARPALS],
    contents: ['median-nerve', 'flexor-digitorum-superficialis', 'flexor-digitorum-profundus', 'flexor-pollicis-longus'],
    bones: [...FOREARM, ...HAND.filter((id) => id.startsWith('metacarpal'))],
    trim: [cut(['median-nerve', 'flexor-digitorum-superficialis', 'flexor-digitorum-profundus', 'flexor-pollicis-longus', ...FOREARM], 755, 870)],
    injuries: ['median-carpal-tunnel', 'lunate-dislocation', 'median-recurrent', 'median-palmar'],
    cases: ['case-carpal-tunnel-palm', 'case-lunate', 'case-sheath-spread'],
  }),
  space({
    id: 'ulnar-canal',
    name: 'Ulnar canal',
    short: 'Guyon’s canal',
    also: ['Guyon', 'Guyon canal', 'Guyon tunnel'],
    regions: ['left-hand'],
    walls: ['pisiform', 'hamate', 'pisohamate', 'flexor-retinaculum'],
    contents: ['ulnar-nerve', 'ulnar-superficial-branch', 'ulnar-deep-branch', 'ulnar-artery', 'superficial-palmar-arch'],
    bones: [...CARPALS.filter((id) => id !== 'pisiform' && id !== 'hamate'), ...HAND.filter((id) => id.startsWith('metacarpal')), ...FOREARM],
    trim: [cut(['ulnar-nerve', 'ulnar-superficial-branch', 'ulnar-artery', ...FOREARM], 770, 860)],
    injuries: ['ulnar-wrist', 'ulnar-deep', 'ulnar-superficial', 'hook-of-hamate', 'hammer-hand'],
    cases: ['case-cyclist', 'case-hamate-hook', 'case-hammer', 'case-ulnar-paradox'],
  }),
  space({
    id: 'snuffbox',
    name: 'Anatomical snuffbox',
    also: ['snuff box', 'hollow at the base of the thumb', 'scaphoid fracture'],
    regions: ['left-hand'],
    walls: ['abductor-pollicis-longus', 'extensor-pollicis-brevis', 'extensor-pollicis-longus', 'scaphoid', 'trapezium', 'radius', 'metacarpal-1'],
    contents: ['radial-artery', 'superficial-radial-nerve', 'cephalic-vein', 'extensor-carpi-radialis-longus', 'extensor-carpi-radialis-brevis'],
    bones: ['lunate', 'trapezoid', 'capitate', 'metacarpal-2', 'metacarpal-3', 'ulna'],
    trim: [cut(['abductor-pollicis-longus', 'extensor-pollicis-brevis', 'extensor-pollicis-longus', 'extensor-carpi-radialis-longus', 'extensor-carpi-radialis-brevis', 'radius', 'ulna', 'radial-artery', 'superficial-radial-nerve', 'cephalic-vein'], 765, 855)],
    inside: { through: ['abductor-pollicis-longus', 'extensor-pollicis-brevis', 'extensor-pollicis-longus', 'extensor-carpi-radialis-longus', 'extensor-carpi-radialis-brevis'], hide: [], words: ['See the floor', 'See the tendons'] },
    side: 'lateral',
    injuries: ['scaphoid', 'thumb-extensor-rupture', 'radial-superficial', 'radial-artery-cut', 'de-quervain'],
    cases: ['case-scaphoid-xray', 'case-scaphoid-blood', 'case-tight-watch', 'case-epl-rupture'],
  }),
  space({
    id: 'intercostal-space',
    name: 'Intercostal space',
    short: 'Space between two ribs',
    also: ['between the ribs', 'VAN', 'costal groove', 'neurovascular bundle', 'thoracentesis'],
    regions: ['chest'],
    walls: ['rib-6', 'rib-7', 'external-intercostals', 'internal-intercostals', 'innermost-intercostals'],
    contents: ['posterior-intercostal-veins', 'posterior-intercostal-arteries', 'intercostal-nerves'],
    trim: [{ parts: ['rib-6', 'rib-7', 'external-intercostals', 'internal-intercostals', 'innermost-intercostals', 'posterior-intercostal-veins', 'posterior-intercostal-arteries', 'intercostal-nerves'], box: SIDE_OF_CHEST }],
    side: 'lateral',
    injuries: ['shingles', 'rib-fracture', 'open-pneumothorax', 'tension-pneumothorax', 'hemothorax', 'pleural-effusion'],
    cases: ['case-needle-above-rib', 'case-burning-strip', 'case-notched-ribs', 'case-dull-side'],
  }),
]

const ofRegions = (layer, regions, without = []) =>
  PARTS.filter((p) => p.layer === layer && p.regions.some((r) => regions.includes(r)) && !without.includes(p.id)).map((p) => p.id)
const SUPERFICIAL = ['cephalic-vein', 'basilic-vein', 'median-cubital-vein', 'median-antebrachial-vein', 'dorsal-venous-network']
const HEART = ['right-atrium', 'right-ventricle', 'left-atrium', 'left-ventricle']
const VESSELS = [
  vessels({
    id: 'arteries-upper-limb',
    name: 'Arteries of the upper limb',
    short: 'Axillary to digital arteries',
    also: ['arteries of the arm', 'blood supply of the arm', 'palmar arches', 'anastomosis'],
    regions: ARM_AND_HAND,
    parts: ofRegions('arteries', ARM_AND_HAND),
    bones: ['clavicle', 'scapula', 'humerus', ...FOREARM, ...HAND],
    injuries: ['axillary-artery-high', 'axillary-artery-low', 'brachial-artery-injury', 'radial-artery-cut', 'hammer-hand', 'finger-artery', 'supracondylar'],
  }),
  vessels({
    id: 'veins-upper-limb',
    name: 'Veins of the upper limb',
    short: 'Superficial and deep veins',
    also: ['veins of the arm', 'superficial veins', 'deep veins', 'venae comitantes'],
    regions: ARM_AND_HAND,
    parts: [...SUPERFICIAL, ...ofRegions('veins', ARM_AND_HAND, SUPERFICIAL)],
    bones: ['clavicle', 'scapula', 'humerus', ...FOREARM, ...HAND],
    inside: { through: SUPERFICIAL, hide: [], words: ['See the deep veins', 'See the superficial veins'] },
  }),
  vessels({
    id: 'aorta',
    name: 'Aorta and its branches',
    short: 'In the thorax',
    also: ['thoracic aorta', 'aortic arch', 'ascending aorta', 'branches of the aortic arch'],
    regions: ['chest'],
    parts: [
      'ascending-aorta', 'aortic-arch', 'thoracic-aorta', 'left-coronary-artery', 'right-coronary-artery', 'brachiocephalic-trunk', 'common-carotid-arteries', 'subclavian-arteries',
      'posterior-intercostal-arteries', 'subcostal-arteries', 'superior-phrenic-arteries',
    ],
    bones: CAGE,
    around: HEART,
    injuries: ['aorta-rupture', 'aortic-dissection', 'aortic-aneurysm', 'coarctation', 'aortic-stenosis'],
    cases: ['case-faint-stairs', 'case-hoarse'],
  }),
  vessels({
    id: 'great-veins',
    name: 'Great veins of the thorax',
    short: 'Venae cavae and azygos system',
    also: ['superior vena cava', 'inferior vena cava', 'azygos system', 'brachiocephalic veins', 'SVC', 'IVC'],
    regions: ['chest'],
    parts: [
      'superior-vena-cava', 'inferior-vena-cava', 'brachiocephalic-veins', 'internal-jugular-veins', 'subclavian-veins', 'azygos-vein', 'hemi-azygos-vein',
      'accessory-hemi-azygos-vein', 'posterior-intercostal-veins', 'subcostal-veins', 'internal-thoracic-veins',
    ],
    bones: CAGE,
    around: HEART,
    injuries: ['tension-pneumothorax', 'cardiac-tamponade'],
    cases: ['case-gasping'],
  }),
]

export const TOPICS = [...MUSCLES, ...NERVES, ...JOINTS, ...SPACES, ...VESSELS, ...ABDOMEN_TOPICS, ...BACK_TOPICS, ...PELVIS_TOPICS]
