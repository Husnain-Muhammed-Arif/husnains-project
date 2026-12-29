import assert from 'node:assert/strict'
import { test } from 'node:test'
import { ALIASES } from '../data/aliases.js'
import { HEADS, PARTS, partById } from '../data/parts.js'
import { find, sideAsked } from './find.js'

const first = (text) => find(text).results[0]?.part.id
const ids = (text) => find(text).results.map((r) => r.part.id)

test('every part is found first by its full name', () => {
  for (const part of PARTS) assert.equal(first(part.name), part.id)
})

test('every other name belongs to a real part and finds it', () => {
  for (const [id, names] of Object.entries(ALIASES)) {
    assert.ok(partById.has(id), id)
    for (const name of names) assert.ok(ids(name).includes(id), `${name} does not find ${id}`)
  }
})

test('short names, starts of words and everyday words work', () => {
  assert.equal(first('scaph'), 'scaphoid')
  assert.equal(first('ecrl'), 'extensor-carpi-radialis-longus')
  assert.equal(first('FDP'), 'flexor-digitorum-profundus')
  assert.equal(first('funny bone'), 'ulnar-nerve')
  assert.equal(first('5th metacarpal'), 'metacarpal-5')
  assert.equal(first('nerve median'), 'median-nerve')
  for (const id of ['median-nerve', 'flexor-retinaculum', 'flexor-pollicis-longus']) {
    assert.ok(ids('carpal tunnel').includes(id))
  }
})

test('small spelling mistakes still find the part, and are marked as close', () => {
  for (const [typed, id] of [
    ['scafoid', 'scaphoid'],
    ['brachoradialis', 'brachioradialis'],
    ['triquitrum', 'triquetrum'],
    ['median nerv', 'median-nerve'],
  ]) {
    assert.equal(first(typed), id, typed)
  }
  assert.equal(find('scafoid').close, true)
  assert.equal(find('scaphoid').close, false)
})

test('plurals and filler words work', () => {
  assert.equal(ids('phalanges').length, 14)
  assert.deepEqual(ids('fingers').toSorted(), ids('finger').toSorted())
  assert.equal(ids('carpals').length, ids('carpal').length)
  assert.ok(ids('radial arteries').includes('radial-artery'))
  assert.deepEqual(ids('arteries').toSorted(), ids('artery').toSorted())
  assert.equal(first('left radius'), 'radius')
  assert.equal(first('right radius'), 'radius')
  assert.equal(first('right scafoid'), 'scaphoid')
  // These have a side of their own.
  assert.deepEqual(ids('right lung').includes('left-lung'), false)
  assert.equal(first('left lung'), 'left-lung')
  assert.equal(first('right atrium'), 'right-atrium')
  assert.deepEqual(['right humerus', 'Left ulna', 'humerus', 'left and right'].map(sideAsked), ['right', 'left', null, null])
  assert.equal(first('the scaphoid'), 'scaphoid')
  assert.ok(ids('thumb nerve').includes('median-digital-branches'))
  for (const text of ['flexors', 'metacarpals', 'arteries']) assert.equal(find(text).close, false, text)
})

test('heads of muscles are found by their own words, and stay out of the list of the whole muscle', () => {
  for (const { id, name } of HEADS) assert.equal(first(name), id)
  assert.equal(first('long head of biceps'), 'biceps-brachii-long')
  assert.equal(first('rear deltoid'), 'deltoid-spinal')
  assert.equal(first('upper trapezius'), 'trapezius-descending')
  assert.deepEqual(ids('deltoid'), ['deltoid'])
  assert.equal(first('biceps'), 'biceps-brachii')
})

test('nothing typed or nonsense gives no results', () => {
  for (const text of ['', '   ', '?!', 'xyzzyq', 'eyebrow']) assert.deepEqual(ids(text), [], text)
})
