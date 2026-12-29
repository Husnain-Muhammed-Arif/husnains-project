import assert from 'node:assert/strict'
import { test } from 'node:test'
import { INJURIES } from '../data/injuries.js'
import { effectsOf } from './effects.js'
import { signsIn } from './labels.js'

test('every injury shows the muscles too, and the key says how healthy ones look', () => {
  // In the chest they would cover what is hurt.
  for (const injury of INJURIES.filter((i) => !i.show)) {
    const effects = { ...injury, ...effectsOf(injury) }
    assert.ok(effects.layers.includes('muscles'), injury.id)
    assert.ok(signsIn(effects, 'works').includes('fit'), injury.id)
  }
})

test('a close view knows where to look', () => {
  for (const { id, area, near } of INJURIES) if (area === 'close') assert.ok(near?.length >= 3, id)
})
