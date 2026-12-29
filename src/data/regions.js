import { armsOf, isIn, modelOf, onArm, PARTS, partById } from './parts.js'

// Every region of the body, for the Study menu. The id is the region of the parts in parts.js,
// so a region opens by itself when it has parts.
// Regions that belong together are one group. Its arrow in the menu joins them: "Whole left arm".
const ARM = [['upper-arm', 'Shoulder and upper arm'], ['hand', 'Forearm and hand']]
const LEG = [['thigh', 'Hip and thigh'], ['foot', 'Leg and foot']]
const limb = (side, name, list) => ({ name: `${side} ${name}`, side, list: list.map(([id, text]) => [`${side.toLowerCase()}-${id}`, text]) })

export const COLUMNS = [
  [limb('Left', 'arm', ARM), limb('Left', 'leg', LEG)],
  [limb('Right', 'arm', ARM), limb('Right', 'leg', LEG)],
  [
    { name: 'Head and neck', list: [['head', 'Head'], ['neck', 'Neck']] },
    { name: 'Torso', list: [['chest', 'Chest'], ['back', 'Back'], ['abdomen', 'Abdomen'], ['pelvis', 'Pelvis', 'Genderless: no reproductive organs yet']] },
  ],
].map((groups) =>
  groups.map(({ name, side, list }) => {
    const regions = list.map(([id, text, note]) => ({ id, name: text, note, side, ready: PARTS.some((p) => isIn(p, [id])) }))
    return { name, whole: `Whole ${name.toLowerCase()}`, regions, ready: regions.every((r) => r.ready) }
  }),
)

export const GROUPS = COLUMNS.flat()
export const REGIONS = GROUPS.flatMap((g) => g.regions)
export const regionById = new Map(REGIONS.map((r) => [r.id, r]))
const fullName = ({ name, side }) => (side ? `${side} ${name.toLowerCase()}` : name)
// The name of one region, or of some together: "Whole left arm", or "Left shoulder and upper arm, chest".
export function placeName(ids) {
  const group = ids.length > 1 && GROUPS.find((g) => g.regions.length === ids.length && g.regions.every((r) => ids.includes(r.id)))
  return group ? group.whole : ids.map((id, i) => fullName(regionById.get(id))[i ? 'toLowerCase' : 'toString']()).join(', ')
}

// The same without a side, for what counts for both arms: "Forearm and hand", "Whole arm".
export function bothSides(ids) {
  const name = placeName(ids).replace(/^(Whole )?(left|right) /i, (_, whole) => whole ?? '')
  return name[0].toUpperCase() + name.slice(1)
}

// Every region that is finished.
export const DONE = REGIONS.filter((r) => r.ready).map((r) => r.id)

// What the student can look at closely, one after the other with the button at the bottom.
// The name is the end of "See ...". Each is explained in viewer/framing.js. Those of the right arm start with "right".
const AREAS = {
  'left-upper-arm': [{ id: 'upper', name: 'upper arm' }],
  'left-hand': [{ id: 'hand', name: 'hand' }, { id: 'forearm', name: 'forearm' }],
  'right-upper-arm': [{ id: 'right upper', name: 'upper arm' }],
  'right-hand': [{ id: 'right hand', name: 'hand' }, { id: 'right forearm', name: 'forearm' }],
  chest: [{ id: 'chest', name: 'chest' }],
  abdomen: [{ id: 'abdomen', name: 'abdomen' }],
  back: [{ id: 'back', name: 'back' }],
  pelvis: [{ id: 'pelvis', name: 'pelvis' }],
}
// From where a region is seen first.
export const sideOf = (regions) => (regions.length === 1 && regions[0] === 'back' ? 'back' : 'palm')
export function areasOf(regions) {
  if (regions.length === 1) return AREAS[regions[0]]
  const arms = armsOf(regions)
  const onlyArms = regions.every((r) => armsOf([r]).length)
  const sided = (r, area) => (arms.length === 2 && armsOf([r]).length ? { ...area, name: `${armsOf([r])[0]} ${area.name}` } : area)
  return [{ id: 'all', name: !onlyArms ? 'all of it' : arms.length === 2 ? 'both arms' : 'whole arm' }, ...regions.flatMap((r) => AREAS[r].map((a) => sided(r, a)).reverse())]
}
// The regions that must open for these parts, next to those that are open. A nerve that runs through two regions
// needs only one of them. A part of the arm opens in the arm that is open, or else in this one: left or right.
export function regionsFor(ids, open = [], arm = 'left') {
  const parts = ids.map((id) => partById.get(id)).filter(Boolean)
  const needed = new Set([...open.map(modelOf), ...parts.filter((p) => p.regions.length === 1).map((p) => p.region)])
  for (const p of parts) if (!p.regions.some((r) => needed.has(r))) needed.add(p.region)
  const own = new Set(open.map(modelOf))
  const arms = armsOf(open)
  return joined(open, onArm([...needed].filter((r) => !own.has(r)), arms.length === 1 ? arms[0] : arm))
}
// The parts that Previous and Next go through: the same layer, in the open regions. A shared part, such as T6, is in the
// chest too, but Next must not open the chest when only the back is open.
export function besidePart(part, open) {
  const places = isIn(part, open) ? open : part.regions
  return PARTS.filter((p) => p.layer === part.layer && isIn(p, places))
}
// Always in the order of the menu.
export const joined = (...lists) => {
  const wanted = new Set(lists.flat())
  return REGIONS.filter((r) => wanted.has(r.id)).map((r) => r.id)
}
