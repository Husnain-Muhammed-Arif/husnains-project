import assert from 'node:assert/strict'
import test from 'node:test'
import { clockOf, EXAM_KINDS, examKindById } from './kinds.js'
import { SECONDS } from './session.js'

test('every exam type has a name, a text, a clock or none, and choices that exist', () => {
  assert.equal(examKindById.size, EXAM_KINDS.length)
  for (const k of EXAM_KINDS) {
    assert.ok(k.name && k.text, k.id)
    assert.ok(['parts', 'organs', 'topics', 'places', 'players'].includes(k.asks), k.id)
    assert.equal(k.clock, SECONDS[k.id], k.id)
    assert.equal(clockOf(k), k.pace ?? (k.clock ? `${k.clock} seconds each` : 'No clock'))
  }
})
