import { PARTS, partById } from '../data/parts.js'

// What stands on the hand in Injury mode: the signs, their key, and the labels.
// view: 'works' (what stops working) or 'skin' (what goes numb).

// The words in the key. The looks themselves are in viewer/injuryLook.js and injury.css.
export const SIGNS = {
  ring: 'Injured here',
  sore: 'Painful here',
  break: 'Broken bone',
  lost: 'Not working',
  partly: 'Weaker',
  pulls: 'Muscle involved',
  band: 'Band still works',
  noflow: 'No blood',
  lowflow: 'Less blood',
  flow: 'Blood flows',
  air: 'Air',
  blood: 'Blood',
  fluid: 'Fluid',
  signal: 'Nerve with signal',
  silent: 'Nerve without signal',
  healthy: 'Healthy',
  fit: 'Healthy', // the same, when muscles are shown too
  numb: 'Numb',
  feels: 'Feels normal',
}

// The signs that can be seen right now, in the order of SIGNS.
export function signsIn({ type, signs, cuts, numb, sore, layers, hide }, view) {
  const seen = new Set()
  if (!sore && cuts.some((c) => !c.above)) seen.add('ring')
  if (view === 'skin') {
    seen.add('feels')
    if (numb.size > 0) seen.add('numb')
  } else if (type !== 'nerve') {
    for (const [id, { sign, rest, fingers, above, below }] of signs) {
      if (hide?.includes(id)) continue
      seen.add(sign)
      if (rest) seen.add(rest)
      // Only a piece is marked, so the rest of the part can be seen too.
      if (!fingers && !above && !below) continue
      const { layer } = partById.get(id)
      if (layer === 'muscles') seen.add('pulls')
      if (layer === 'arteries') seen.add('flow')
    }
    // Healthy bones look like bones. Healthy muscles are soft red, the other healthy parts pale.
    if (layers.includes('muscles')) seen.add('fit')
    else if (PARTS.some((p) => p.layer !== 'bones' && layers.includes(p.layer) && !signs.has(p.id))) seen.add('healthy')
  } else {
    seen.add('fit')
    for (const { sign } of signs.values()) {
      if (sign === 'cut') seen.add('signal').add('silent')
      else seen.add(sign)
    }
  }
  return Object.keys(SIGNS).filter((id) => seen.has(id))
}

const REGIONS = [
  { test: /^(Rotator cuff|Scapulohumeral|(Anterior|Posterior) axio-)/, many: 'These shoulder muscles' },
  { test: /of the arm$/, many: 'These arm muscles' },
  { test: /forearm/, many: 'These forearm muscles' },
  { test: /^(Thenar|Adductor)/, many: 'Thumb muscles' },
  { test: /^(Hypothenar|Short muscle)/, many: 'Small hand muscles' },
]

function muscleLabels(muscles, room) {
  const inState = (state) => [...muscles].filter(([, m]) => m.state === state).map(([id]) => id)
  const lost = REGIONS.map(({ test, many }) => {
    const parts = inState('lost').filter((id) => test.test(partById.get(id).group))
    return { parts, text: `${parts.length === 1 ? partById.get(parts[0]).name : many} stopped working` }
  }).filter((l) => l.parts.length > 0)
  const weak = inState('partly')
  const partly = { parts: weak, text: weak.length === 1 ? `${partById.get(weak[0]).name} is weaker` : 'These muscles are weaker' }
  // The biggest groups win if there is not enough room.
  const groups = [...lost, ...(weak.length > 0 ? [partly] : [])]
  return groups.sort((a, b) => b.parts.length - a.parts.length).slice(0, room)
}

// secret: in a mystery nothing is said until the answer.
// At most four labels. Each has a text and what it points to:
//   cuts: [{ on, y, fingers, thumbSide }], a spot on a part. parts: any of these parts. numb: the skin of these nerves.
export function labelsOf({ type, cuts, cutLabel, note, muscles, numb, labels: more, secret }, view) {
  if (secret) return []
  if (type !== 'nerve') {
    return [{ id: 'cut', cuts, text: cutLabel }, ...more.map(({ text, ...spot }, i) => ({ id: `more-${i}`, cuts: [spot], text }))]
  }
  const ringed = cuts.filter((c) => !c.above)
  const higher = cuts.filter((c) => c.above)
  const labels = []
  if (ringed.length > 0) labels.push({ id: 'cut', cuts: ringed, text: cutLabel ?? 'Nerve injured here' })
  if (higher.length > 0) labels.push({ id: 'cut', cuts: higher, text: 'Injured higher up' })
  if (note) labels.push({ id: 'cut', cuts: [note], text: note.text })
  if (view === 'skin') {
    if (numb.size > 0) labels.push({ id: 'numb', numb, text: 'Numb here' })
    return labels
  }
  const groups = muscleLabels(muscles, 4 - labels.length)
  return [...labels, ...groups.map((g) => ({ id: g.parts[0], ...g }))]
}

const GAP = 8

// Puts the labels left and right of the hand, close to what they point to, without overlapping.
// items: [{ x, y, w, h }], the spot and the size of the label. hand: { left, right } on screen.
// box: { width, top, bottom, leftBottom }, leftBottom being the room above the key.
export function placeLabels(items, hand, { width, top, bottom, leftBottom = bottom }) {
  const places = items.map(() => null)
  for (const side of ['left', 'right']) {
    const column = items
      .map((item, i) => ({ ...item, i }))
      .filter((item) => (item.x < width / 2 ? 'left' : 'right') === side)
      .sort((a, b) => a.y - b.y)
    const end = side === 'left' ? leftBottom : bottom
    let y = top
    for (const item of column) {
      item.top = Math.max(y, item.y - item.h / 2)
      y = item.top + item.h + GAP
    }
    // Too low: move up again, from the last one.
    let limit = end
    for (const item of column.toReversed()) {
      item.top = Math.min(item.top, limit - item.h)
      limit = item.top - GAP
    }
    for (const { i, w, top: labelTop } of column) {
      const beside = side === 'left' ? hand.left - 20 - w : hand.right + 20
      places[i] = { side, top: labelTop, left: Math.min(Math.max(beside, GAP), width - w - GAP) }
    }
  }
  return places
}
