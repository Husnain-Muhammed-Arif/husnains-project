import { ALIASES } from '../data/aliases.js'
import { HEADS, LAYERS, PARTS } from '../data/parts.js'

const ORDINALS = { '1st': 'first', '2nd': 'second', '3rd': 'third', '4th': 'fourth', '5th': 'fifth' }
const SINGULAR = { veins: 'vein', arteries: 'artery', nerves: 'nerve', muscles: 'muscle tendon', ligaments: 'ligament', bones: 'bone' }

// Lower case, no accents or punctuation, so "Guyon's" and "guyons" match.
export const plain = (text) =>
  text
    .normalize('NFD')
    .replace(/[\u0300-\u036f'’.]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
    .split(' ')
    .map((word) => ORDINALS[word] ?? word)
    .join(' ')

const layerName = new Map(LAYERS.map((l) => [l.id, l.name]))

// Most parts are there on both sides. Then these words only say which one is meant, see sideAsked().
const SIDES = ['left', 'right']

// What can be found: its name, other names for it, and other words that lead to it.
export function entry(called, others, more) {
  const name = plain(called)
  const aliases = others.map((text) => ({ text, plain: plain(text) }))
  const words = [name, ...aliases.map((a) => a.plain), plain(more)].join(' ').split(' ')
  return { name, aliases, words, sided: SIDES.some((s) => name.split(' ').includes(s)) }
}

export const PART_INDEX = [...PARTS, ...HEADS].map((part) => ({
  part,
  ...entry(part.name, ALIASES[part.id] ?? [], `${part.group} ${layerName.get(part.layer)} ${SINGULAR[part.layer] ?? ''}`),
}))

// "fingers" also finds "finger", "arteries" finds "artery". Leaves words like "radius" and "pollicis" alone.
export const single = (word) => {
  if (word.length < 4 || !word.endsWith('s') || /(ss|us|is)$/.test(word)) return word
  return word.endsWith('ies') ? `${word.slice(0, -3)}y` : word.slice(0, -1)
}

const starts = (words) => (typed) =>
  words.some((word) => word.startsWith(typed) || word.startsWith(single(typed)) || single(word).startsWith(typed))

// Words that say nothing about which part is meant.
const FILLER = new Set(['the', 'of', 'in', 'and'])

// query: all that was typed. typed: the words of it that matter.
export function asked(text) {
  const query = plain(text)
  const words = query.split(' ')
  const useful = words.filter((word) => !FILLER.has(word))
  return { query, typed: useful.length ? useful : words }
}

// Which arm the student asks for: 'left', 'right', or null.
export function sideAsked(text) {
  const named = SIDES.filter((s) => plain(text).split(' ').includes(s))
  return named.length === 1 ? named[0] : null
}

// "Right lung" is another part than "left lung", but "right scaphoid" is just the scaphoid.
function useful(typed, sided) {
  const others = sided ? typed : typed.filter((word) => !SIDES.includes(word))
  return others.length ? others : typed
}

// Lower is better, null is no match.
export function rank({ name, aliases, words, sided }, want) {
  const { query } = want
  const typed = useful(want.typed, sided)
  if (name === query) return { rank: 0 }
  const same = aliases.find((a) => a.plain === query)
  if (same) return { rank: 1, alias: same.text }
  if (name.startsWith(query)) return { rank: 2 }
  if (typed.every(starts(name.split(' ')))) return { rank: 3 }
  const alias = aliases.find((a) => typed.every(starts(a.plain.split(' '))))
  if (alias) return { rank: 4, alias: alias.text }
  return typed.every(starts(words)) ? { rank: 5 } : null
}

// How many letters must be added, removed or changed to turn the typed word into the start of a real one.
function mistakes(typed, word) {
  let row = Array.from({ length: word.length + 1 }, (_, i) => i)
  for (let i = 1; i <= typed.length; i++) {
    const last = row
    row = [i]
    for (let j = 1; j <= word.length; j++) {
      row[j] = Math.min(last[j] + 1, row[j - 1] + 1, last[j - 1] + (typed[i - 1] === word[j - 1] ? 0 : 1))
    }
  }
  return Math.min(...row)
}

const allowed = (word) => (word.length >= 8 ? 2 : word.length >= 5 ? 1 : 0)

const sound = (word) => word.replaceAll('ph', 'f') // "scafoid"

export function closeMatch({ words, sided }, { typed }) {
  let total = 0
  for (const t of useful(typed, sided)) {
    const best = Math.min(...words.map((word) => mistakes(sound(t), sound(word))))
    if (best > allowed(t)) return null
    total += best
  }
  return { rank: total }
}

export const collect = (match) =>
  PART_INDEX.map((e) => ({ part: e.part, ...match(e) }))
    .filter((r) => r.rank !== undefined)
    .sort((a, b) => a.rank - b.rank) // equal ranks keep the order of the parts list
    // "biceps" gives the muscle, and only words like "long head" give a head of it.
    .filter((r, _, all) => !r.part.whole || !all.some((o) => o.part.id === r.part.whole && o.rank <= r.rank))

// Returns { results: [{ part, alias }], close }. close: nothing matched exactly, these are spelled alike.
export function find(text) {
  const want = asked(text)
  if (!want.query) return { results: [], close: false }
  const results = collect((e) => rank(e, want))
  if (results.length) return { results, close: false }
  const alike = collect((e) => closeMatch(e, want))
  return { results: alike, close: alike.length > 0 }
}
