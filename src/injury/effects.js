import { PARTS, partById } from '../data/parts.js'
import { FEELING, NERVE_PARENT, NERVE_SUPPLY } from '../data/relations.js'

// The same order as NERVES in scripts/export_skin.py: the skin model stores a number for each.
export const SKIN_NERVES = [
  'median-palmar-branch', 'median-digital-branches', 'superficial-radial-nerve', 'ulnar-palmar-branch',
  'ulnar-dorsal-branch', 'ulnar-superficial-branch', 'lateral-antebrachial-cutaneous',
  'medial-antebrachial-cutaneous', 'posterior-antebrachial-cutaneous',
  // From here on: NERVES in scripts/export_arm_skin.py.
  'superior-lateral-brachial-cutaneous', 'inferior-lateral-brachial-cutaneous', 'posterior-brachial-cutaneous', 'medial-brachial-cutaneous',
]

const pair = (entry) => (Array.isArray(entry) ? entry : [entry])

// Works out what an injury does.
// muscles: for each muscle that is hit, { state: 'lost' or 'partly', gone, left, why }
//   gone and left are the nerves that no longer and still supply it, as [nerve ID, which part].
// nerves: the nerves that no longer work. numb: those that feel skin.
// signs: how a part is marked on the hand, { sign, y }. A part without a sign is healthy.
// layers: what is shown on the hand.
export function effectsOf(injury) {
  return injury.type === 'nerve' ? nerveEffects(injury) : otherEffects(injury)
}

// For the other types, the data says which parts are hit.
// show: the layers, for an injury of the chest. Left out: the bones, the muscles and those of the parts that are hit.
function otherEffects({ type, hit, regions, show }) {
  const { '*': rest, ...named } = hit
  const signs = new Map(Object.entries(named))
  // Muscles always, so the hand does not look like a skeleton.
  const layers = new Set(['bones', 'muscles', ...[...signs.keys()].map((id) => partById.get(id).layer)])
  // Blood flows in all the arteries that are not named, or in none of them.
  if (type === 'artery') {
    for (const { id, layer, regions: places } of PARTS) {
      if (layer === 'arteries' && places.some((r) => regions.includes(r)) && !signs.has(id)) signs.set(id, rest ?? { sign: 'flow', why: 'It is not hurt.' })
    }
  }
  return { muscles: new Map(), nerves: new Set(), numb: new Set(), signs, layers: show ?? [...layers] }
}

function nerveEffects({ nerves, trunk, cuts, hurts = {}, maybe = {}, muscles: hit = {} }) {
  const cut = new Set(nerves)
  const muscles = new Map()
  for (const [id, entries] of Object.entries(NERVE_SUPPLY)) {
    // A main nerve has no parent. It is hurt only for the muscles listed under trunk.
    const isGone = (nerve) => cut.has(nerve) || (!NERVE_PARENT[nerve] && trunk.includes(id))
    const all = entries.map(pair)
    const gone = all.filter(([nerve]) => isGone(nerve))
    const left = all.filter(([nerve]) => !isGone(nerve))
    if (hit[id]) muscles.set(id, { state: hit[id][0], gone, left, title: hit[id][0] === 'lost' ? 'Does not work' : 'Weaker', why: hit[id][1] })
    else if (maybe[id]) muscles.set(id, { state: 'partly', gone: all, left: [], why: maybe[id] })
    else if (gone.length > 0) muscles.set(id, { state: left.length > 0 ? 'partly' : 'lost', gone, left })
  }
  const signs = new Map([...muscles].map(([id, { state }]) => [id, { sign: state }]))
  for (const id of nerves) signs.set(id, { sign: 'silent' })
  for (const { on, y, above } of cuts) signs.set(on, above ? { sign: 'silent' } : { sign: 'cut', y })
  // The nerves the signal comes through, up to the main nerve.
  for (const id of [...nerves, ...cuts.map((c) => c.on), ...Object.keys(hurts)]) {
    for (let up = id; up; up = NERVE_PARENT[up]?.[0]) if (!signs.has(up)) signs.set(up, { sign: 'signal' })
  }
  return { muscles, nerves: cut, numb: new Set(SKIN_NERVES.filter((n) => cut.has(n))), signs, layers: ['nerves', 'muscles', 'bones'] }
}

const nameOf = (id) => partById.get(id).name
const list = (entries) => entries.map(([nerve, where]) => (where ? `${where} (${nameOf(nerve)})` : nameOf(nerve))).join('; ')

function muscleStatus(id, { muscles }) {
  const hit = muscles.get(id)
  if (!hit) return { state: 'healthy', title: 'Still works', lines: [`Nerve: ${list(NERVE_SUPPLY[id].map(pair))}.`] }
  if (hit.why) return { state: hit.state, title: hit.title ?? 'May still work', lines: [hit.why] }
  if (hit.state === 'lost') return { state: 'lost', title: 'Does not work', lines: [`Its nerve is hurt: ${list(hit.gone)}.`] }
  return { state: 'partly', title: 'Works in part', lines: [`Lost: ${list(hit.gone)}.`, `Still works: ${list(hit.left)}.`] }
}

function nerveStatus(id, { cuts, hurts }, { nerves }) {
  const cut = cuts.find((c) => c.on === id)
  if (cut?.above) return { state: 'silent', title: 'Does not work', lines: ['It is hurt higher up, outside our model.'] }
  if (cut) return { state: 'silent', title: 'Hurt at the ring', lines: ['Above the ring it still works. Below it, no signal gets through.'] }
  if (nerves.has(id)) return { state: 'silent', title: 'Does not work', lines: ['It starts below the injury, so no signal reaches it.'] }
  const branches = [...nerves].filter((n) => NERVE_PARENT[n]?.[0] === id).map(nameOf)
  const lines = hurts?.[id] ? [hurts[id]] : branches.length > 0 ? [`Hurt branch: ${branches.join('; ')}.`] : []
  return { state: 'signal', title: 'Still works', lines }
}

function skinStatus(id, { numb }) {
  const { gone, left } = feelingOf(id, numb)
  if (gone.length === 0) return { state: 'feels', title: 'Feels normal', lines: [left.length > 0 ? `Nerve: ${list(left)}.` : 'Its nerves are not hurt.'] }
  if (left.length === 0) return { state: 'numb', title: 'Numb', lines: [`Hurt nerve: ${list(gone)}.`] }
  return { state: 'numb', title: 'Numb in part', lines: [`Numb: ${list(gone)}.`, `Still feels: ${list(left)}.`] }
}

const TITLES = {
  lost: 'Does not work',
  partly: 'Suffers most',
  pulls: 'Still works',
  band: 'Still works',
  sore: 'Painful, but works',
  break: 'Broken',
  signal: 'At risk',
  flow: 'Blood flows',
  lowflow: 'Less blood',
  noflow: 'No blood',
  air: 'Air around the lung',
  blood: 'Blood around the lung',
  fluid: 'Fluid around the lung',
}

function otherStatus({ id, layer }, { signs }) {
  const hit = signs.get(id)
  if (!hit) return { state: 'healthy', title: layer === 'bones' ? 'Not broken' : 'Not hurt', lines: [] }
  const inPart = hit.fingers || hit.above || hit.below || hit.ball
  const title = hit.title ? `${hit.title}${hit.ball && !hit.slope ? ' at the marked place' : ''}` : inPart && ['lost', 'noflow', 'lowflow'].includes(hit.sign) ? `${TITLES[hit.sign]} at the marked place` : TITLES[hit.sign]
  return { state: hit.sign, title, lines: [hit.why] }
}

// What the panel says about a tapped part.
export function statusOf({ id, layer }, injury, effects) {
  if (injury.type !== 'nerve') return otherStatus({ id, layer }, effects)
  if (layer === 'muscles') return muscleStatus(id, effects)
  if (layer === 'nerves') return nerveStatus(id, injury, effects)
  if (layer === 'skin') return skinStatus(id, effects)
  return { state: 'healthy', title: 'Not changed', lines: ['A nerve injury does not damage this part itself.'] }
}

// Which nerves feel one area of the skin, split into those that still work and those that do not.
export function feelingOf(skinId, numb) {
  const all = Object.entries(FEELING).flatMap(([nerve, areas]) =>
    areas.map(pair).filter(([area]) => area === skinId).map(([, where]) => [nerve, where]),
  )
  return { gone: all.filter(([nerve]) => numb.has(nerve)), left: all.filter(([nerve]) => !numb.has(nerve)) }
}
