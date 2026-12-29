import assert from 'node:assert/strict'
import test from 'node:test'
import { answer, finish, makeChoices, next, rightChoice, score, startSession } from './session.js'

const parts = [
  ...['a', 'b'].map((id) => ({ id, group: 'small' })),
  ...['c', 'd', 'e', 'f', 'g', 'h'].map((id) => ({ id, group: 'big' })),
]
const wrongChoice = (s) => s.choices.find((c) => c !== s.queue[0])

test('4 different choices that include the answer, similar parts first', () => {
  for (const { id, group } of parts) {
    for (let i = 0; i < 50; i++) {
      const choices = makeChoices(parts, id)
      assert.equal(new Set(choices).size, 4)
      assert.ok(choices.includes(id))
      const same = choices.filter((c) => parts.find((p) => p.id === c).group === group)
      assert.equal(same.length, group === 'small' ? 2 : 4)
    }
  }
})

test('all right: every part asked once, full score', () => {
  let s = startSession(parts, 8)
  const asked = []
  while (s.phase !== 'done') {
    asked.push(s.queue[0])
    s = next(answer(s, s.queue[0]))
  }
  assert.equal(new Set(asked).size, 8)
  assert.equal(asked.length, 8)
  assert.deepEqual(score(s), { right: 8, answered: 8, missed: [] })
})

test('a missed part returns after 3 others and still counts as missed', () => {
  let s = startSession(parts, 8)
  const missed = s.queue[0]
  s = next(answer(s, wrongChoice(s)))
  for (let i = 0; i < 3; i++) {
    assert.notEqual(s.queue[0], missed)
    s = next(answer(s, s.queue[0]))
  }
  assert.equal(s.queue[0], missed)
  while (s.phase !== 'done') s = next(answer(s, s.queue[0]))
  assert.deepEqual(score(s), { right: 7, answered: 8, missed: [missed] })
})

test('running out of time counts as missed, and the part comes back until right', () => {
  let s = startSession(parts, 1)
  const id = s.queue[0]
  for (let i = 0; i < 3; i++) {
    s = answer(s, null)
    assert.equal(s.correct, false)
    s = next(s)
    assert.equal(s.queue[0], id)
  }
  s = next(answer(s, id))
  assert.equal(s.phase, 'done')
  assert.deepEqual(score(s), { right: 0, answered: 1, missed: [id] })
})

test('a second answer to the same question is ignored', () => {
  const s = answer(startSession(parts, 8), null)
  assert.equal(answer(s, s.queue[0]), s)
})

test('both kinds of exam follow the same rules', () => {
  assert.equal(startSession(parts, 8).kind, 'name')
  let s = startSession(parts, 8, 'find')
  // In a Find it exam any part can be tapped, not only one of the choices.
  const tapped = parts.find((p) => !s.choices.includes(p.id)).id
  s = answer(s, tapped)
  assert.equal(s.correct, false)
  assert.equal(s.picked, tapped)
  assert.equal(next(s).kind, 'find')
})

test('ending early only counts the parts answered', () => {
  let s = startSession(parts, 8)
  s = next(answer(s, s.queue[0]))
  assert.deepEqual(score(finish(s)), { right: 1, answered: 1, missed: [] })
})

test('cases: own answers in changing order, the first one is right', () => {
  const cases = ['x', 'y'].map((id) => ({ id, answers: ['yes', 'no', 'maybe', 'never'].map((a) => `${id} ${a}`) }))
  const places = new Set()
  for (let i = 0; i < 100; i++) {
    const s = startSession(cases, 10, 'case')
    const id = s.queue[0]
    assert.deepEqual([...s.choices].sort(), [...cases.find((c) => c.id === id).answers].sort())
    assert.equal(rightChoice(s), `${id} yes`)
    places.add(s.choices.indexOf(rightChoice(s)))
    assert.equal(answer(s, `${id} yes`).correct, true)
    const missed = answer(s, `${id} no`)
    assert.equal(missed.correct, false)
    assert.deepEqual(score(missed).missed, [id])
    assert.deepEqual(next(missed).queue.slice().sort(), ['x', 'y'])
  }
  assert.equal(places.size, 4)
})

test('a test of one saved part still has 4 choices, from the same layer first', () => {
  const pool = ['bone', 'bone', 'bone', 'bone', 'nerve', 'nerve'].map((layer, i) => ({ id: `${layer}${i}`, group: `g${i}`, layer }))
  for (let i = 0; i < 30; i++) {
    const s = startSession([pool[0]], 1, 'name', Math.random, pool)
    assert.equal(s.total, 1)
    assert.deepEqual([...s.choices].sort(), ['bone0', 'bone1', 'bone2', 'bone3'])
  }
})
