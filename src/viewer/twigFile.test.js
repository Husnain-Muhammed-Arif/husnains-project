import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { PARTS, partById } from '../data/parts.js'
import { TWIG_LAYERS } from '../data/twigs.js'
import { pack, tubes, unpack } from './twigFile.js'

const LIMIT = 4 * 1024 * 1024 // all files together, so phones load them quickly
const file = (layer) => readFileSync(new URL(`../../public/models/left-hand/twigs-${layer}.bin`, import.meta.url))
const open = (layer) => unpack(Uint8Array.from(file(layer)).buffer)

test('a file with small branches gives back what was put in', () => {
  const lines = [
    { points: [[0, 0, 0], [0.01, 0.002, 0], [0.02, 0, 0.03]], radii: [0.0003, 0.0002, 0.0001] },
    { points: [[0.05, 0.3, 0], [0.05, 0.31, 0]], radii: [0.0001, 0.0001] },
  ]
  const [a, b] = unpack(pack([{ partId: 'x', level: 'main', lines }, { partId: 'y', level: 'fine', lines: lines.slice(1) }]).buffer)
  assert.deepEqual([a.partId, a.level, b.partId, b.level, ...a.counts, ...b.counts], ['x', 'main', 'y', 'fine', 3, 2, 2])
  const all = lines.flatMap((l) => l.points).flat()
  all.forEach((v, i) => assert.ok(Math.abs(v - a.points[i]) < 1e-5))
  assert.ok(Math.abs(a.radii[1] - 0.0002) < 4e-6)
  const { position, normal, index } = tubes(a, 3)
  assert.equal(index.length, 3 * 3 * 6)
  assert.ok(Math.max(...index) < position.length / 3)
  assert.equal(tubes(a, 3, 0.5).position.length, 3 * 3 * 3) // half of the lines: only the first
  // Every point lies as far from its line as the branch is thick.
  for (let i = 0; i < normal.length; i += 3) {
    assert.ok(Math.abs(Math.hypot(normal[i], normal[i + 1], normal[i + 2]) - 1) < 1e-4)
    const k = Math.floor(i / 9)
    const d = Math.hypot(...[0, 1, 2].map((c) => position[i + c] - a.points[k * 3 + c]))
    assert.ok(Math.abs(d - a.radii[k]) < 1e-6)
  }
})

test('every small branch belongs to a real vessel or nerve of its own layer', () => {
  for (const layer of TWIG_LAYERS) {
    for (const g of open(layer)) {
      assert.equal(partById.get(g.partId)?.layer, layer, g.partId)
      assert.ok(['main', 'fine'].includes(g.level))
      // Thick lines first, so a phone can leave out the last ones.
      let at = 0
      const thick = [...g.counts].map((n) => Math.max(...g.radii.subarray(at, (at += n))))
      assert.ok(thick.every((r, i) => !i || r <= thick[i - 1] + 1e-9), g.partId)
      assert.ok(g.points.every(Number.isFinite) && g.counts.every((n) => n > 1), g.partId)
    }
  }
})

test('small branches are not parts, so no exam can ask them', () => {
  assert.ok(PARTS.every((p) => !/twig|small branch/i.test(p.id + p.name)))
})

test('the small branches stay small enough for phones', () => {
  assert.ok(TWIG_LAYERS.reduce((n, layer) => n + file(layer).length, 0) < LIMIT)
})
