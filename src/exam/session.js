// The rules of Exam mode, kept apart from the screens so they can be tested.

// name: a part glows, name it. find: a name is given, tap the part. Turning the hand takes time.
// Three more kinds have no clock: case, a patient story, organ, a question of the organ quiz, and mystery, see mystery.js.
export const SECONDS = { name: 10, find: 20 }
const CHOICES = 4
const RETURN_AFTER = 3 // a missed part comes back after up to this many others

export function shuffle(list, random = Math.random) {
  const a = [...list]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

// Wrong choices come from the same group first, then from the same layer, so they are worth thinking about.
// A mystery draws its own choices. A case brings its own answers. So does a question of the organ quiz: answers, or things to put in order or to match.
export function makeChoices(parts, id, random = Math.random) {
  const answer = parts.find((p) => p.id === id)
  const list = listOf(answer)
  if (list) {
    const mixed = shuffle(list, random)
    // Never in the right order already.
    return same(mixed, list) ? [...list.slice(1), list[0]] : mixed
  }
  if (answer.draw) return answer.draw(random)
  if (answer.answers) return shuffle(answer.answers, random)
  const others = shuffle(parts.filter((p) => p.id !== id), random)
  const similar = others.filter((p) => p.group === answer.group)
  const rest = others.filter((p) => p.group !== answer.group)
  const near = rest.filter((p) => p.layer === answer.layer)
  const far = rest.filter((p) => p.layer !== answer.layer)
  const wrong = [...similar, ...near, ...far].slice(0, CHOICES - 1)
  return shuffle([answer, ...wrong], random).map((p) => p.id)
}

// The right answer of a question that is a whole list: the steps in order, or what belongs to each first half of a pair.
const listOf = (question) => question.steps ?? question.pairs?.map((p) => p[1])
const same = (a, b) => a === b || (Array.isArray(a) && Array.isArray(b) && a.length === b.length && a.every((x, i) => x === b[i]))

function ask(session, random) {
  return {
    ...session,
    phase: 'asking',
    choices: makeChoices(session.pool, session.queue[0], random),
    picked: null,
    clues: 0, // opened by the student, for a mystery
    turn: session.turn + 1,
    returning: session.queue[0] in session.firstTry,
  }
}

// pool: where the wrong choices come from. A test of a few saved parts still needs 4 choices.
export function startSession(parts, count, kind = 'name', random = Math.random, pool = parts) {
  const queue = shuffle(parts, random).slice(0, count).map((p) => p.id)
  return ask({ kind, parts, pool, queue, total: queue.length, firstTry: {}, points: {}, turn: 0 }, random)
}

// For a part that is its ID, for a case the first of its answers, for an order or pairs a list.
export function rightChoice(session) {
  const id = session.queue[0]
  const asked = session.parts.find((p) => p.id === id)
  return listOf(asked) ?? asked.answers?.[0] ?? id
}

// choiceId is null when the time ran out. For an order or pairs it is a list, and only right when all of it is.
export function answer(session, choiceId) {
  if (session.phase !== 'asking') return session
  const id = session.queue[0]
  const correct = same(choiceId, rightChoice(session))
  const firstTry = id in session.firstTry ? session.firstTry : { ...session.firstTry, [id]: correct }
  const points = id in session.firstTry ? session.points : { ...session.points, [id]: correct ? FULL - CLUE_COSTS * session.clues : 0 }
  return { ...session, phase: 'answered', picked: choiceId, correct, firstTry, points }
}

// A mystery is worth 100 points, and each clue costs 25.
export const FULL = 100
export const CLUE_COSTS = 25
export const openClue = (session) => (session.phase === 'asking' ? { ...session, clues: session.clues + 1 } : session)
export const points = (session) => Object.values(session.points).reduce((sum, n) => sum + n, 0)

export function next(session, random = Math.random) {
  if (session.phase !== 'answered') return session
  const [id, ...queue] = session.queue
  if (!session.correct) queue.splice(Math.min(RETURN_AFTER, queue.length), 0, id)
  if (queue.length === 0) return { ...session, queue, phase: 'done' }
  return ask({ ...session, queue }, random)
}

export const finish = (session) => ({ ...session, phase: 'done' })

export function score(session) {
  const seen = Object.entries(session.firstTry)
  return {
    right: seen.filter(([, ok]) => ok).length,
    answered: seen.length,
    missed: seen.filter(([, ok]) => !ok).map(([id]) => id),
  }
}
