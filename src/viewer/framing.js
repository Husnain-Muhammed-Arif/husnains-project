import { Box3, MathUtils, Raycaster, Vector3 } from 'three'
import { armsOf, partById } from '../data/parts.js'
import { acrossX, isTurned } from './mirror.js'

export const FOV = 30
// What should fit on screen, in metres. The middle of the hand is at 0.
const HAND = { width: 0.17, height: 0.25, y: 0.01 }
const TIGHT_HAND = { width: 0.17, height: 0.22, y: -0.005 } // on a phone, where room is scarce
const FOREARM = { width: 0.2, height: 0.5, y: 0.12 }
const REACH = { width: 0.17, height: 0.34, y: 0.055 } // from the fingertips to the red part of the forearm muscles
const CLOSE = { width: 0.11, height: 0.13, y: 0 }

const onRight = (mesh) => isTurned(mesh) || new Box3().setFromObject(mesh).getCenter(new Vector3()).x < 0
// The space around the bones of these regions (or bones by their own ID), with the middle of the left hand at 0. The flesh
// needs some more. right: of an arm, only the bones of the right one. Otherwise only those of the left one.
export function boxOf(bones, centre, regions, right = false) {
  const box = new Box3()
  bones
    .filter((b) => {
      const { id, region } = partById.get(b.userData.partId)
      if (!regions) return true
      return (regions.includes(region) && (!armsOf([region]).length || onRight(b) === right)) || regions.includes(id)
    })
    .forEach((b) => box.expandByObject(b))
  return box.translate(centre)
}
// The same place in the scene on the other side of the body.
export const acrossScene = (x, centre) => acrossX(x - centre.x) + centre.x
// area: these regions. Undefined: all that are open.
const BONES_OF = { all: undefined, upper: ['left-upper-arm'], chest: ['chest'], abdomen: ['abdomen', 'xiphoid', 'rib-8'], back: ['back', 'hip-bones'], pelvis: ['pelvis', 'hip-bones'] }

const raycaster = new Raycaster()
// Seen from behind, also when no bone is in the way.
const BACK_MUSCLES = /^Posterior axio-appendicular|back muscle|^Erector|^Transversospinalis|^Suboccipital|^Fascia of the back|^Gluteal|^Lateral rotator/

function bestSide(mesh, bones) {
  const { id, group, layer } = partById.get(mesh.userData.partId)
  if (BACK_MUSCLES.test(group) || id === 'inferior-transverse-scapular') return 'back'
  // The ribs hide the heart from every side. Then the front, as in the books. The same for organs.
  if ((layer === 'organs' && id !== 'esophagus') || id === 'phrenic-nerves') return 'palm'
  return clearSide(mesh, bones)
}

// Is more of this part visible from the palm or from the back, with only these shapes in the way?
function clearSide(mesh, shapes) {
  const pos = mesh.geometry.attributes.position
  const step = Math.max(1, Math.floor(pos.count / 60))
  const others = shapes.filter((b) => b !== mesh && b.userData.partId !== mesh.userData.partId)
  const point = new Vector3()
  const count = { palm: 0, back: 0 }
  for (const [side, z] of [['palm', 1], ['back', -1]]) {
    const direction = new Vector3(0, 0, -z)
    for (let i = 0; i < pos.count; i += step) {
      point.fromBufferAttribute(pos, i).applyMatrix4(mesh.matrixWorld)
      raycaster.set(point.clone().setZ(point.z + z), direction)
      const own = raycaster.intersectObject(mesh, false)[0]
      if (!own || own.distance < 0.9995) continue
      const blocked = raycaster.intersectObjects(others, false)[0]
      if (!blocked || blocked.distance > own.distance) count[side]++
    }
  }
  // A nerve or vessel along the whole arm is often as easy to see from both sides. Then the front, as in the books. The same for organs.
  return count.back > count.palm * (mesh.userData.long ? 1.3 : partById.get(mesh.userData.partId).layer === 'organs' ? 1.6 : 1) ? 'back' : 'palm'
}

// From where the camera looks at the left arm and the chest. lateral is the side of the thumb, and the left side of the body.
// For the right arm lateral and medial are the other way round.
const DIRECTIONS = { palm: [0, 1], back: [0, -1], lateral: [1, 0], medial: [-1, 0] }
export const OPPOSITE = { palm: 'back', back: 'palm', lateral: 'medial', medial: 'lateral' }

// Where the camera should go. right: it is about the right arm. Its areas can start with "right". view is { side, area, near, load, keep, clear } or { focus: partId, close }.
// near: with area 'close', the middle of the view, in millimetres as in the model files. A fourth number: how high the view is.
// close: go near small parts of the fingers too. Exams leave it out, to show which finger it is.
// area 'all' or another one in BONES_OF: measured from the bones, so it fits every region.
// clear: keep the top of the arm clear of the buttons there.
// bare: only the title is over the model, without the layer buttons and those at the bottom.
// size is the size of the 3D view in pixels.
// around: the meshes of the connected parts, if these should fit too.
// trim: cuts long vessels short, see trimmed.js.
// fit: only these parts are in view, an organ that is shown alone. With a focus too, the camera goes near that part, or
// with whole: true it keeps all of the organ in view, from side, or from where the part can be seen. alone: their meshes.
// area 'home': the whole model behind the home screen, beside the menu, or above it on a phone. offset moves the whole
// picture on the screen, so the model can still turn around its own middle.
// Behind the home screen the arms and trunk are in view. They turn around this point, the middle of the body.
export const HOME_MIDDLE = [-0.2715, 0.345, -0.06]
const SEE_THROUGH = ['pleura', 'pericardium', 'greater-omentum', 'lesser-omentum', 'spinal-dura']
export function frameView({ area = '', ...rest }, { mesh, around, bones, centre, alone }, size, right = false) {
  const view = { ...rest, area: area.replace('right ', '') }
  if (view.area === 'home') {
    const tall = size.width <= 600
    const height = tall ? 1.6 : 1.13
    const distance = height / 2 / Math.tan(MathUtils.degToRad(FOV / 2))
    const target = HOME_MIDDLE
    const offset = tall ? [0, 0.185 * height, 0] : [(-0.17 * height * size.width) / size.height, 0, 0]
    return { position: [target[0], target[1], target[2] + distance], target, distance, offset }
  }
  // Without the layer buttons there is only one row on a phone.
  const topBar = size.width > 800 ? 64 : view.clear || view.bare || alone ? 72 : 116
  const hand = view.clear && size.width <= 600 ? TIGHT_HAND : HAND
  const whole = { forearm: FOREARM, close: CLOSE, reach: REACH }[view.area] ?? hand
  const target = view.area === 'close' ? new Vector3(...view.near).divideScalar(1000).add(centre) : new Vector3(0, whole.y, 0)
  if (right) target.x = acrossScene(target.x, centre)
  let { width, height } = whole
  if (view.area === 'close' && view.near[3]) {
    height = view.near[3] / 1000
    width = height * 0.85
  }
  let { side } = view
  const measured = view.area in BONES_OF
  if (measured) {
    const box = boxOf(bones, centre, BONES_OF[view.area], right)
    const room = box.getSize(new Vector3())
    box.getCenter(target)
    // It must also fit when it is turned.
    width = Math.max(room.x, room.z) + 0.08
    height = room.y + 0.06
  }

  if (alone) {
    const box = new Box3()
    alone.forEach((m) => box.expandByObject(m))
    const all = box.getSize(new Vector3())
    // It must also fit when it is turned.
    width = Math.max(all.x, all.z) * 1.2
    height = all.y * 1.2
    if (mesh) {
      // The other muscles turn see-through around a selected muscle, so only bones can hide it.
      const muscle = partById.get(mesh.userData.partId).layer === 'muscles'
      side ??= muscle ? bestSide(mesh, bones) : clearSide(mesh, alone.filter((m) => !SEE_THROUGH.includes(m.userData.partId)))
      if (!view.whole) {
        box.setFromObject(mesh)
        const part = box.getSize(new Vector3())
        width = Math.min(width, Math.max(0.09, part.x * 1.5))
        height = Math.min(height, Math.max(0.09, part.y * 1.5))
      }
    }
    box.translate(centre).getCenter(target)
  } else if (mesh) {
    side = bestSide(mesh, bones)
    const box = new Box3().setFromObject(mesh).translate(centre)
    around?.forEach((m) => box.union(new Box3().setFromObject(m).translate(centre)))
    const part = box.getSize(new Vector3())
    if (around) {
      box.getCenter(target)
      width = Math.max(0.1, part.x * 1.25)
      height = Math.max(0.15, part.y * 1.15)
    } else if (Math.max(part.x, part.y) < 0.05 && (view.close || box.min.y > 0.03)) {
      // Small: move closer. Near the wrist always, because other parts surround it.
      box.getCenter(target)
      width *= 0.6
      height *= 0.6
    } else if (box.max.y > 0.12 || !partById.get(mesh.userData.partId).regions.includes('left-hand')) {
      // Reaches into the forearm, or is not in the hand at all, such as the coccyx: fit all of it.
      box.getCenter(target)
      width = Math.max(0.16, part.x * 1.3)
      height = Math.max(0.25, part.y * 1.15)
    }
  }
  // Parts must fit below the buttons at the top of the screen. A whole region also above those at the bottom.
  const covered = mesh || alone || view.clear || measured ? topBar / size.height : 0
  const below = measured && !mesh && !view.bare && size.width <= 800 ? 104 / size.height : 0
  const half = Math.tan(MathUtils.degToRad(FOV / 2))
  const aspect = size.width / size.height
  const distance = Math.max(height / (1 - covered - below) / 2 / half, width / 2 / (half * aspect))
  target.y += distance * half * (covered - below)
  const [x, z] = DIRECTIONS[side] ?? DIRECTIONS.palm
  return { position: [target.x + distance * (right ? -x : x), target.y, target.z + distance * z], target: target.toArray(), side }
}
