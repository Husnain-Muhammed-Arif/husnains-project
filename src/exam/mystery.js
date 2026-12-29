// Mystery injury: the model shows a patient without any labels, and the student works out what is injured.
// The patients are the injuries of Injury mode, with the texts that stand there.
import { INJURIES, injuryById } from '../data/injuries.js'
import { modelOf, partById } from '../data/parts.js'
import { effectsOf } from '../injury/effects.js'
import { SIGNS } from '../injury/labels.js'
import { shuffle } from './session.js'

// "At the elbow" is only a name together with its nerve.
export const injuryName = ({ type, name, group }) => (type === 'nerve' ? `${group}: ${name.charAt(0).toLowerCase()}${name.slice(1)}` : name)


// What the model shows before the answer: an injury, as InjuryOverlay and the rest want it, but with the answer left out.
// blind: the place itself is not shown. For a nerve the ring would be the whole answer, so the muscles and the skin must
// tell it. All other injuries keep their mark: without it there would be nothing to see.
export function secretOf(id) {
  const injury = injuryById.get(id)
  const effects = effectsOf(injury)
  const { numb, layers } = effects
  const secret = { ...injury, ...effects, secret: true }
  if (injury.type !== 'nerve') return secret
  const signs = new Map([...effects.signs].filter(([part]) => ['muscles', 'skin'].includes(partById.get(part).layer)))
  return { ...secret, blind: true, signs, cuts: [], near: undefined, ringAt: undefined, layers: layers.filter((l) => l !== 'nerves') }
}

// What can be seen, in words that can be compared. Two injuries with the same picture are never offered together.
const looks = new Map()
function lookOfPatient(id) {
  if (!looks.has(id)) {
    const { signs, numb, blind } = secretOf(id)
    looks.set(id, `${[...signs].map(([part, { sign }]) => `${part}:${sign}`).sort()}|${[...numb].sort()}|${blind ?? ''}`)
  }
  return looks.get(id)
}
// The same parts can be marked at two places, such as two discs. That can be seen if the rings are far enough apart.
const APART = 15 // millimetres
function sameSpot({ cuts: [a] }, { cuts: [b] }) {
  if (a?.at && b?.at) return Math.hypot(...a.at.map((x, i) => x - b.at[i])) < APART
  return !(a?.y && b?.y && a.on === b.on) || Math.abs(a.y - b.y) * 1000 < APART
}
export const looksLike = (a, b) => lookOfPatient(a) === lookOfPatient(b) && sameSpot(secretOf(a), secretOf(b))

// Words that say where or how, and so do not give a name away: the model shows as much.
const stem = (word) => word.slice(0, 6)
const PLAIN = new Set(
  `above abdomen after ankle artery back base behind below belly bile bladder blood bone bones branch broken cancer chest children clavicle
  cutaneous deep elbow extensor finger fingers flexor forearm fracture front groin hand heart inner inside joint kidney lateral ligament liver lower lung
  lungs medial middle muscle narrow neck nerve nerves outer outside palm pancreas part pelvis pubic radius ribs scapula scapular shoulder side skin spine spinal stomach
  sternum tendon tendons thigh thumb torn under upper vein veins vertebra wall wrist`.split(/\s+/).map(stem),
)
const wordsOf = (text) => text.toLowerCase().match(/[a-zé]{4,}/g) ?? []
// Does this text hold a word that belongs to the name of the injury?
export function tells(text, { type, name, group }) {
  const own = new Set(wordsOf(type === 'nerve' ? `${name} ${group}` : name).map(stem).filter((w) => !PLAIN.has(w)))
  return wordsOf(text).some((w) => own.has(stem(w)))
}

// Up to three clues, from hard to easy. A text that holds a word of the answer is skipped.
export function cluesOf(id) {
  const injury = injuryById.get(id)
  const { lost, sign, tests, cause } = injury
  // The shared code comes without the texts of the injuries.
  if (!lost || !sign) return []
  const safe = (name, texts) => texts.filter((t) => !tells(t, injury)).map((text) => ({ name, text }))
  const [test, ...more] = safe('How to test it', tests)
  // Many texts go on from the name of the sign: "Night pain. It wakes the person." Without that name they are no use.
  const found = tells(sign.name, injury) ? [/^(It|They|This|These|That|Always|With|Only|In|Between|From) /.test(sign.text) ? '' : sign.text] : [`${sign.name}. ${sign.text}`, `${sign.name}.`]
  const clues = [safe('What is lost', lost)[0], safe('What you find', found).filter((c) => c.text)[0] ?? test, safe('How it happened', [cause])[0]].filter(Boolean)
  // A test takes the place of a text that says too much.
  return [...clues, ...[test, ...more].filter((t) => t && !clues.includes(t))].slice(0, 3)
}

// The signs without words that would be the answer, such as "Blood" for blood around the lung.
export const safeSigns = (ids, injury) =>
  ids.filter((id) => !tells(SIGNS[id], injury) && !(['air', 'blood', 'fluid'].includes(id) && wordsOf(injury.name).includes(id)))

// The patients of these regions.
export const mysteriesIn = (regions) =>
  INJURIES.filter((i) => i.regions.some((r) => regions.map(modelOf).includes(r))).map(({ id, regions: places }) => ({
    id,
    regions: places,
    draw: (random) => mysteryChoices(id, random),
  }))

// Four answers: the right one, and three that are worth thinking about. Never one that looks the same as another.
export function mysteryChoices(id, random = Math.random) {
  const asked = injuryById.get(id)
  const near = (i) => (i.group === asked.group && i.type === asked.type ? 0 : i.type === asked.type && i.regions[0] === asked.regions[0] ? 1 : i.regions.some((r) => asked.regions.includes(r)) ? 2 : 3)
  const others = shuffle(INJURIES.filter((i) => i.id !== id), random).sort((a, b) => near(a) - near(b))
  const chosen = [asked]
  for (const i of others) {
    if (chosen.length === 4) break
    if (!chosen.some((c) => looksLike(c.id, i.id) || injuryName(c) === injuryName(i))) chosen.push(i)
  }
  return shuffle(chosen, random).map((i) => i.id)
}

// What a tap on a part says: never why, because that would be the answer.
const WORDS = {
  lost: 'Does not work', partly: 'Weaker, or hurt', sore: 'Painful', break: 'Broken', noflow: 'No blood', lowflow: 'Less blood', numb: 'Numb',
  signal: 'At risk', air: 'Not normal', blood: 'Not normal', fluid: 'Not normal',
}
export const findingOf = (state) => WORDS[state] ?? null
