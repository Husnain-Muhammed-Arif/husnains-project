import assert from 'node:assert/strict'
import test from 'node:test'
import { modelOf, PARTS } from './parts.js'
import { ISOLATED } from './organs.js'
import { areasOf, besidePart, GROUPS, joined, placeName, REGIONS, regionById } from './regions.js'
import { STAGES } from '../home/stages.js'
import { LAYERS } from './parts.js'

test('every part belongs to a region that is open', () => {
  for (const p of PARTS) assert.ok(regionById.get(p.region)?.ready, `${p.id}: ${p.region}`)
})

test('only regions with parts are open', () => {
  assert.equal(regionById.size, REGIONS.length)
  for (const r of REGIONS) assert.equal(r.ready, PARTS.some((p) => p.region === modelOf(r.id)), r.id)
})

test('head and neck are two regions, and so are the parts of the torso', () => {
  const names = (group) => GROUPS.find((g) => g.name === group).regions.map((r) => r.name)
  assert.deepEqual(names('Head and neck'), ['Head', 'Neck'])
  assert.deepEqual(names('Torso'), ['Chest', 'Back', 'Abdomen', 'Pelvis'])
  assert.equal(GROUPS.find((g) => g.name === 'Left arm').whole, 'Whole left arm')
})

test('everything in Isolate mode stands under a region that is open', () => {
  for (const o of ISOLATED) assert.ok(o.regions.length > 0 && o.regions.every((id) => regionById.get(id)?.ready), o.id)
  assert.equal(placeName(['left-hand']), 'Left forearm and hand')
  assert.equal(placeName(['left-upper-arm', 'left-hand']), 'Whole left arm')
  assert.equal(placeName(['left-upper-arm', 'chest']), 'Left shoulder and upper arm, chest')
})

test('a group can only be joined when all its regions are open, and every open region has a view', () => {
  for (const g of GROUPS) assert.equal(g.ready, g.regions.every((r) => r.ready), g.name)
  for (const r of REGIONS.filter((x) => x.ready)) assert.ok(areasOf([r.id]).length > 0, r.id)
  const arm = joined(['left-hand'], ['left-upper-arm', 'left-hand'])
  assert.deepEqual(arm, ['left-upper-arm', 'left-hand'])
  assert.deepEqual(areasOf(arm).map((a) => a.id), ['all', 'upper', 'forearm', 'hand'])
})

test('the background shows layers that exist, always with the bones', () => {
  const ids = LAYERS.map((l) => l.id)
  for (const s of STAGES) assert.ok(s.layers.includes('bones') && s.layers.every((l) => ids.includes(l)), s.id)
})

test('Next stays in the open regions, also from a part that two regions share', () => {
  const named = (id, open) => besidePart(PARTS.find((p) => p.id === id), open)
  assert.ok(named('vertebra-t6', ['back']).every((p) => p.regions.includes('back')))
  assert.ok(named('vertebra-t6', ['chest', 'back']).some((p) => p.id === 'manubrium'))
  // Opened from My notes with another region in view: its own regions count.
  assert.ok(named('manubrium', ['back']).some((p) => p.id === 'xiphoid'))
})
