import assert from 'node:assert/strict'
import test from 'node:test'
import { makeRoom, roomFor } from './room.js'

test('a computer keeps every region, a weak phone only the last ones', () => {
  assert.equal(roomFor({ touch: false, memory: 4 }), Infinity)
  assert.equal(roomFor({ touch: true, memory: 8 }), Infinity)
  assert.equal(roomFor({ touch: true, memory: 4 }), 2)
  assert.equal(roomFor({ touch: true }), 2) // Safari
})

test('regions in view always stay, and the one that was open longest ago goes first', () => {
  assert.deepEqual(makeRoom([], ['chest'], 2), { used: ['chest'], forget: [] })
  assert.deepEqual(makeRoom(['chest', 'left-upper-arm'], ['abdomen'], 2), { used: ['abdomen', 'chest'], forget: ['left-upper-arm'] })
  assert.deepEqual(makeRoom(['abdomen', 'chest'], ['chest'], 2), { used: ['chest', 'abdomen'], forget: [] })
  assert.deepEqual(makeRoom(['back'], ['chest', 'abdomen', 'left-upper-arm'], 2), { used: ['chest', 'abdomen', 'left-upper-arm'], forget: ['back'] })
  // On the home screen nothing is open: the last ones stay, so going back to them is quick.
  assert.deepEqual(makeRoom(['abdomen', 'chest'], [], 2), { used: ['abdomen', 'chest'], forget: [] })
  assert.deepEqual(makeRoom(['a', 'b', 'c'], ['d'], Infinity), { used: ['d', 'a', 'b', 'c'], forget: [] })
})
