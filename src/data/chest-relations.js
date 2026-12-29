// What connects to what in the chest. relations.js adds these to its own lists, which explain the form.

const to = (from, last, id) => Array.from({ length: last - from + 1 }, (_, i) => `${id}-${id === 'vertebra' ? 't' : ''}${from + i}`)
const ribs = (from, last = from) => to(from, last, 'rib')
const vertebrae = (from, last = from) => to(from, last, 'vertebra')
const only = (words, ids) => ids.map((id) => [id, words])

export const ORIGIN = {
  'pectoralis-major': ['manubrium', 'sternum-body', 'costal-cartilages'],
  'pectoralis-minor': ribs(3, 5),
  subclavius: ribs(1),
  'serratus-anterior': ribs(1, 8),
  trapezius: vertebrae(1, 12),
  'rhomboid-minor': vertebrae(1),
  'rhomboid-major': vertebrae(2, 5),
  'latissimus-dorsi': [...vertebrae(7, 12), ...ribs(10, 12)],
  'external-intercostals': ribs(1, 11),
  'internal-intercostals': [...ribs(1, 11), 'costal-cartilages'],
  'innermost-intercostals': ribs(1, 11),
  'transversus-thoracis': ['sternum-body', 'xiphoid'],
  diaphragm: ['xiphoid', 'costal-cartilages', ...ribs(7, 12)],
  'serratus-posterior-superior': vertebrae(1, 3),
  'serratus-posterior-inferior': vertebrae(11, 12),
  'levatores-costarum': vertebrae(1, 11),
}

export const INSERTION = {
  'external-intercostals': ribs(2, 12),
  'internal-intercostals': [...ribs(2, 12), 'costal-cartilages'],
  'innermost-intercostals': ribs(2, 12),
  'transversus-thoracis': ['costal-cartilages'],
  'serratus-posterior-superior': ribs(2, 5),
  'serratus-posterior-inferior': ribs(9, 12),
  'levatores-costarum': ribs(1, 12),
}

export const ATTACHES_TO = {
  'sternoclavicular-ligaments': ['manubrium'],
  'costoclavicular-ligament': ribs(1),
  'interclavicular-ligament': ['manubrium'],
  'intervertebral-discs': vertebrae(1, 12),
  'anterior-longitudinal-ligament': [...vertebrae(1, 12), 'intervertebral-discs'],
  'posterior-longitudinal-ligament': [...vertebrae(1, 12), 'intervertebral-discs'],
  'ligamenta-flava': vertebrae(1, 12),
  'interspinous-ligaments': vertebrae(1, 12),
  'supraspinous-ligament': vertebrae(1, 12),
  'intertransverse-ligaments': vertebrae(1, 12),
  'rib-head-ligaments': [...ribs(1, 12), ...vertebrae(1, 12), 'intervertebral-discs'],
  'costotransverse-ligaments': [...ribs(1, 12), ...vertebrae(1, 12)],
  'external-intercostal-membrane': ['costal-cartilages'],
  'internal-intercostal-membrane': ribs(1, 12),
}

// Each joint is written once.
export const MEETS = {
  ...Object.fromEntries(
    Array.from({ length: 12 }, (_, i) => i + 1).map((n) => [
      `rib-${n}`,
      [...vertebrae(n), ...(n > 1 && n < 10 ? only('the disc between them too', vertebrae(n - 1)) : []), ...(n < 11 ? ['costal-cartilages'] : [])],
    ]),
  ),
  ...Object.fromEntries(Array.from({ length: 11 }, (_, i) => i + 1).map((n) => [`vertebra-t${n}`, vertebrae(n + 1)])),
  manubrium: ['clavicle', 'sternum-body', ['costal-cartilages', 'the first and second']],
  'sternum-body': ['xiphoid', ['costal-cartilages', 'the second to seventh']],
  xiphoid: [['costal-cartilages', 'the seventh']],
}

const BETWEEN = ['posterior-intercostal-arteries', ['internal-thoracic-arteries', 'by its anterior intercostal arteries'], ['musculophrenic-arteries', 'spaces 7 to 9']]

// The nerve of the levatores costarum is in none of our models.
export const NERVE_SUPPLY = {
  diaphragm: ['phrenic-nerves'],
  'external-intercostals': ['intercostal-nerves'],
  'internal-intercostals': ['intercostal-nerves'],
  'innermost-intercostals': ['intercostal-nerves'],
  'transversus-thoracis': ['intercostal-nerves'],
  'serratus-posterior-superior': ['intercostal-nerves'],
  'serratus-posterior-inferior': ['intercostal-nerves'],
}

export const BLOOD_SUPPLY = {
  'external-intercostals': [...BETWEEN, ['supreme-intercostal-arteries', 'the first two spaces']],
  'internal-intercostals': [...BETWEEN, ['supreme-intercostal-arteries', 'the first two spaces']],
  'innermost-intercostals': [...BETWEEN, ['supreme-intercostal-arteries', 'the first two spaces']],
  'transversus-thoracis': ['internal-thoracic-arteries'],
  diaphragm: [['inferior-phrenic-arteries', 'the largest'], 'superior-phrenic-arteries', 'musculophrenic-arteries'],
  'serratus-posterior-superior': ['posterior-intercostal-arteries'],
  'serratus-posterior-inferior': ['posterior-intercostal-arteries', 'subcostal-arteries'],
  'levatores-costarum': ['posterior-intercostal-arteries'],
}

export const NERVE_PARENT = {
  'recurrent-laryngeal-nerves': ['vagus-nerves'],
  'intercostobrachial-nerves': [['intercostal-nerves', 'the second one']],
}

export const ARTERY_PARENT = {
  'aortic-arch': [['ascending-aorta', 'it goes on under a new name']],
  'thoracic-aorta': [['aortic-arch', 'it goes on under a new name']],
  'brachiocephalic-trunk': ['aortic-arch'],
  'common-carotid-arteries': [['brachiocephalic-trunk', 'the right one'], ['aortic-arch', 'the left one']],
  'subclavian-arteries': [['brachiocephalic-trunk', 'the right one'], ['aortic-arch', 'the left one']],
  'axillary-artery': [['subclavian-arteries', 'it goes on under a new name']],
  'suprascapular-artery': [['subclavian-arteries', 'by the thyrocervical trunk']],
  'transverse-cervical-artery': [['subclavian-arteries', 'by the thyrocervical trunk']],
  'right-pulmonary-artery': ['pulmonary-trunk'],
  'left-pulmonary-artery': ['pulmonary-trunk'],
  'left-coronary-artery': ['ascending-aorta'],
  'right-coronary-artery': ['ascending-aorta'],
  'anterior-interventricular-artery': ['left-coronary-artery'],
  'circumflex-artery': ['left-coronary-artery'],
  'posterior-interventricular-artery': [['right-coronary-artery', 'in most people'], ['circumflex-artery', 'in some people']],
  'internal-thoracic-arteries': ['subclavian-arteries'],
  'musculophrenic-arteries': ['internal-thoracic-arteries'],
  'superior-epigastric-arteries': ['internal-thoracic-arteries'],
  'supreme-intercostal-arteries': [['subclavian-arteries', 'by the costocervical trunk']],
  'posterior-intercostal-arteries': [['thoracic-aorta', 'spaces 3 to 11'], ['supreme-intercostal-arteries', 'spaces 1 and 2']],
  'subcostal-arteries': ['thoracic-aorta'],
  'superior-phrenic-arteries': ['thoracic-aorta'],
}

export const RUNS_WITH = {
  'phrenic-nerves': [['superior-vena-cava', 'the right one'], ['brachiocephalic-veins', 'the right one'], ['inferior-vena-cava', 'the right one']],
  'intercostal-nerves': ['posterior-intercostal-arteries', 'posterior-intercostal-veins'],
  'posterior-intercostal-veins': ['posterior-intercostal-arteries'],
  'subcostal-veins': ['subcostal-arteries'],
  'internal-thoracic-veins': ['internal-thoracic-arteries'],
  'musculophrenic-veins': ['musculophrenic-arteries'],
  'vagus-nerves': [['common-carotid-arteries', 'in the neck'], ['internal-jugular-veins', 'in the neck']],
  'great-cardiac-vein': [['anterior-interventricular-artery', 'first'], ['circumflex-artery', 'then']],
  'middle-cardiac-vein': ['posterior-interventricular-artery'],
  'small-cardiac-vein': ['right-coronary-artery'],
}

export const DRAINS_INTO = {
  'thoracic-duct': [['brachiocephalic-veins', 'the left one, where it begins']],
  'axillary-vein': [['subclavian-veins', 'it goes on under a new name']],
  'subclavian-veins': ['brachiocephalic-veins'],
  'internal-jugular-veins': ['brachiocephalic-veins'],
  'brachiocephalic-veins': ['superior-vena-cava'],
  'azygos-vein': ['superior-vena-cava'],
  'hemi-azygos-vein': ['azygos-vein'],
  'accessory-hemi-azygos-vein': ['azygos-vein', ['hemi-azygos-vein', 'sometimes']],
  'posterior-intercostal-veins': [['azygos-vein', 'on the right'], ['hemi-azygos-vein', 'on the left, the lowest'], ['accessory-hemi-azygos-vein', 'on the left, spaces 4 to 8'], ['brachiocephalic-veins', 'the first space']],
  'subcostal-veins': [['azygos-vein', 'on the right'], ['hemi-azygos-vein', 'on the left']],
  'internal-thoracic-veins': ['brachiocephalic-veins'],
  'musculophrenic-veins': ['internal-thoracic-veins'],
  'superior-phrenic-vein': ['inferior-vena-cava'],
  'great-cardiac-vein': ['coronary-sinus'],
  'middle-cardiac-vein': ['coronary-sinus'],
  'posterior-veins-of-left-ventricle': ['coronary-sinus'],
  'small-cardiac-vein': [['coronary-sinus', 'the small cardiac vein']],
}

// Which way the blood goes through the heart and the lungs.
export const SENDS_BLOOD = {
  'superior-vena-cava': ['right-atrium'],
  'inferior-vena-cava': ['right-atrium'],
  'coronary-sinus': ['right-atrium'],
  'right-atrium': ['right-ventricle'],
  'right-ventricle': ['pulmonary-trunk'],
  'right-pulmonary-artery': ['right-lung'],
  'left-pulmonary-artery': ['left-lung'],
  'right-lung': ['right-pulmonary-veins'],
  'left-lung': ['left-pulmonary-veins'],
  'right-pulmonary-veins': ['left-atrium'],
  'left-pulmonary-veins': ['left-atrium'],
  'left-atrium': ['left-ventricle'],
  'left-ventricle': ['ascending-aorta'],
}

export const LIES_OVER = {
  'skin-lower-chest': ['costal-cartilages', 'xiphoid'],
  'skin-chest-side': ['serratus-anterior', 'latissimus-dorsi', ...ribs(7, 10)],
  'skin-mid-back': ['latissimus-dorsi', ['trapezius', 'its lower end'], ...vertebrae(9, 12)],
}

export const GUARDS = {
  'tricuspid-valve': ['right-atrium', 'right-ventricle'],
  'pulmonary-valve': ['right-ventricle', 'pulmonary-trunk'],
  'mitral-valve': ['left-atrium', 'left-ventricle'],
  'aortic-valve': ['left-ventricle', 'ascending-aorta'],
}

export const HOLDS = {
  'papillary-muscles-right': ['tricuspid-valve'],
  'papillary-muscle-left': ['mitral-valve'],
}

export const INSIDE = {
  'papillary-muscles-right': ['right-ventricle'],
  'papillary-muscle-left': ['left-ventricle'],
}

export const BRINGS_AIR = {
  trachea: ['main-bronchi'],
  'main-bronchi': ['lobar-bronchi'],
  'lobar-bronchi': ['segmental-bronchi-right', 'segmental-bronchi-left'],
  'segmental-bronchi-right': ['right-lung'],
  'segmental-bronchi-left': ['left-lung'],
}

// Moore, pages 650 to 652.
export const ORGAN_BLOOD = {
  'right-atrium': ['right-coronary-artery'],
  'right-ventricle': [['right-coronary-artery', 'most of it'], ['anterior-interventricular-artery', 'the part along it'], ['posterior-interventricular-artery', 'the part along it']],
  'left-atrium': ['left-coronary-artery', 'circumflex-artery'],
  'left-ventricle': [['left-coronary-artery', 'most of it'], 'anterior-interventricular-artery', 'circumflex-artery', ['right-coronary-artery', 'the underside'], 'posterior-interventricular-artery'],
  esophagus: [['thoracic-aorta', 'by its esophageal branches']],
  thymus: [['internal-thoracic-arteries', 'by small branches']],
  pericardium: [['internal-thoracic-arteries', 'by the pericardiacophrenic arteries'], 'musculophrenic-arteries'],
}

export const ORGAN_NERVES = {
  'right-lung': [['vagus-nerves', 'by the pulmonary plexus'], ['sympathetic-trunks', 'by the pulmonary plexus']],
  'left-lung': [['vagus-nerves', 'by the pulmonary plexus'], ['sympathetic-trunks', 'by the pulmonary plexus']],
  esophagus: [['vagus-nerves', 'by the esophageal plexus'], 'sympathetic-trunks'],
  pleura: [['intercostal-nerves', 'the outer layer, along the ribs'], ['phrenic-nerves', 'the outer layer, beside the heart']],
  pericardium: [['phrenic-nerves', 'they feel its pain'], 'vagus-nerves', 'sympathetic-trunks'],
}

// A list of its own. The skin model does not store these nerves, and Injury mode goes by the skin model.
export const FEELS = {
  'supraclavicular-nerves': [['skin-shoulder', 'the top'], ['skin-chest', 'over the clavicle and just below it']],
  'intercostal-nerves': [['skin-chest', 'the lower part'], ['skin-shoulder-blade', 'the lateral part'], 'skin-lower-chest', 'skin-chest-side', ['skin-mid-back', 'the lateral part']],
  'intercostobrachial-nerves': ['skin-armpit', ['skin-arm-front', 'medial side, high up'], ['skin-arm-back', 'medial side, high up']],
}

// The way of the lymph. Moore 383, 604 and 692, Gray's 164, 183 and 205.
export const SENDS_LYMPH = {
  'infraclavicular-nodes': ['axillary-nodes'],
  'diaphragmatic-nodes': ['parasternal-nodes', 'posterior-mediastinal-nodes'],
  'intrapulmonary-nodes': ['bronchopulmonary-nodes'],
  'bronchopulmonary-nodes': ['tracheobronchial-nodes'],
  'tracheobronchial-nodes': ['paratracheal-nodes'],
  'intercostal-nodes': [['thoracic-duct', 'the lower ones']],
  'posterior-mediastinal-nodes': [['thoracic-duct', 'most of them']],
  'right-lung': ['bronchopulmonary-nodes', ['intrapulmonary-nodes', 'its deep part']],
  'left-lung': ['bronchopulmonary-nodes', ['intrapulmonary-nodes', 'its deep part']],
  thymus: ['parasternal-nodes', 'brachiocephalic-nodes', 'tracheobronchial-nodes'],
  esophagus: ['posterior-mediastinal-nodes'],
  diaphragm: ['diaphragmatic-nodes'],
  pleura: ['intercostal-nodes', 'parasternal-nodes'],
}

// Each pair is written once.
export const NEXT_TO = {
  'axillary-nodes': [['lateral-thoracic-artery', 'the front group'], ['subscapular-artery', 'the back group'], ['axillary-vein', 'the outer and top groups'], ['axillary-artery', 'the central and top groups'], ['pectoralis-minor', 'the border of the three levels']],
  'infraclavicular-nodes': [['cephalic-vein', 'beside its end'], 'deltoid', 'pectoralis-major'],
  'interpectoral-nodes': [['pectoralis-major', 'in front of them'], ['pectoralis-minor', 'behind them']],
  'parasternal-nodes': [['internal-thoracic-arteries', 'they lie along it'], ['costal-cartilages', 'in front of them'], ['pleura', 'behind them']],
  'aortic-nodes': [['aortic-arch', 'above and beside them'], ['left-pulmonary-artery', 'below them'], ['recurrent-laryngeal-nerves', 'the left one passes here']],
  'brachiocephalic-nodes': [['brachiocephalic-veins', 'behind them']],
  'paratracheal-nodes': [['trachea', 'between them']],
  'tracheobronchial-nodes': [['trachea', 'at its fork'], ['main-bronchi', 'above and below them']],
  'bronchopulmonary-nodes': [['lobar-bronchi', 'they lie around them']],
  'intrapulmonary-nodes': [['segmental-bronchi-right', 'they lie along them'], ['segmental-bronchi-left', 'they lie along them']],
  'posterior-mediastinal-nodes': [['esophagus', 'they lie around it'], ['thoracic-aorta', 'beside them'], ['pericardium', 'in front of them']],
  pericardium: [
    ['right-atrium', 'inside it'], ['right-ventricle', 'inside it'], ['left-atrium', 'inside it'], ['left-ventricle', 'inside it'], ['ascending-aorta', 'its first part is inside'],
    ['diaphragm', 'its middle has grown together with the sac'], ['esophagus', 'behind it'], ['thymus', 'in front of its upper part'],
  ],
  'phrenic-nerves': [['aortic-arch', 'the left one crosses it'], ['right-lung', 'in front of its root'], ['left-lung', 'in front of its root'], ['subclavian-arteries', 'behind it']],
  'recurrent-laryngeal-nerves': [['aortic-arch', 'the left one hooks around it'], ['subclavian-arteries', 'the right one hooks around it'], ['trachea', 'in the groove behind it'], ['esophagus', 'in the groove in front of it']],
  'thoracic-duct': [['thoracic-aorta', 'on its left'], ['azygos-vein', 'on its right'], ['esophagus', 'in front of it'], ['vertebra-t9', 'behind it']],
  'vagus-nerves': [['aortic-arch', 'the left one crosses it'], ['subclavian-arteries', 'the right one passes in front']],
  'sympathetic-trunks': [['intercostal-nerves', 'joined by short links'], 'azygos-vein'],
  'aortic-arch': [['left-pulmonary-artery', 'the ligamentum arteriosum joins them'], ['brachiocephalic-veins', 'the left one crosses its branches']],
  'pulmonary-trunk': ['ascending-aorta'],
  trachea: [['esophagus', 'behind it'], ['aortic-arch', 'crosses it on the left'], ['azygos-vein', 'crosses it on the right']],
  esophagus: [['left-atrium', 'in front of it'], ['aortic-arch', 'presses on it'], ['main-bronchi', 'the left one presses on it'], ['diaphragm', 'it passes through it'], 'thoracic-aorta'],
  pleura: [['right-lung', 'around it'], ['left-lung', 'around it'], ['diaphragm', 'under it']],
  thymus: [['manubrium', 'in front of it'], ['brachiocephalic-veins', 'the left one is behind it'], ['aortic-arch', 'behind it']],
  'right-lung': [['azygos-vein', 'bends over its root'], 'superior-vena-cava', ['diaphragm', 'under it']],
  'left-lung': [['aortic-arch', 'bends over its root'], 'thoracic-aorta', 'left-ventricle', ['diaphragm', 'under it']],
  'superior-vena-cava': ['ascending-aorta', ['right-pulmonary-artery', 'behind it']],
  'right-pulmonary-veins': [['right-pulmonary-artery', 'behind the upper one']],
  'left-pulmonary-veins': [['left-pulmonary-artery', 'behind the upper one']],
}
