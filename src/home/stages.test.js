import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { LAYERS, onArm, PARTS } from '../data/parts.js'
import { acrossX } from '../viewer/mirror.js'
import { HOME_LAYERS, STAGES } from './stages.js'

const files = new URL('../../public/models/', import.meta.url)

test('every stage of the home screen shows layers that exist', () => {
  for (const s of STAGES) {
    assert.ok(s.layers.every((id) => LAYERS.some((l) => l.id === id)), s.id)
    assert.ok((s.faded ?? []).every((id) => s.layers.includes(id)), s.id)
  }
})

// Made by scripts/make_home_model.py. After a change of a region, run it again.
test('the light model has every region except the left hand, in every stage', () => {
  for (const layer of HOME_LAYERS.filter((id) => id !== 'ligaments')) {
    const file = readFileSync(new URL(`home/${layer}.bin`, files))
    const { regions, parts } = JSON.parse(file.subarray(4, 4 + file.readUInt32LE(0)))
    const left = [...new Set(PARTS.filter((p) => p.layer === layer).map((p) => p.region))]
    const wanted = new Set([...left, ...onArm(left, 'right')].filter((r) => r !== 'left-hand'))
    assert.deepEqual(new Set(regions.map((r) => r.id)), wanted, layer)
    if (layer === 'organs') assert.ok(parts.every((id) => PARTS.some((p) => p.id === id)))
  }
})

test('the light body has its right arm in the place of the left one, turned over', () => {
  for (const layer of HOME_LAYERS.filter((id) => !['ligaments', 'organs'].includes(id))) {
    const file = readFileSync(new URL(`home/${layer}.bin`, files))
    const { regions, low, high } = JSON.parse(file.subarray(4, 4 + file.readUInt32LE(0)))
    let at = 4 + file.readUInt32LE(0)
    const round = (n) => Math.ceil(n / 4) * 4
    let furthest // how far the right hand is from the middle, sideways
    for (const { id, points, triangles } of regions) {
      if (id === 'right-hand') furthest = Math.min(...Array.from({ length: points }, (_, i) => low[0] + (file.readUInt16LE(at + i * 6) / 65535) * (high[0] - low[0])))
      at += round(points * 6) + round(points * 3) + round(points) + round(triangles * 6)
    }
    assert.equal(at, file.length, layer)
    // The two hands are the outer ends of the body.
    const model = readFileSync(new URL(`left-hand/${layer}.glb`, files))
    const { accessors, meshes } = JSON.parse(model.subarray(20, 20 + model.readUInt32LE(12)))
    const left = Math.max(...meshes.flatMap((m) => m.primitives).map((p) => accessors[p.attributes.POSITION].max[0]))
    assert.ok(Math.abs(acrossX(left) - furthest) < 0.004, `${layer}: ${left} ${furthest}`)
  }
})
