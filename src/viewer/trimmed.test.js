import assert from 'node:assert/strict'
import test from 'node:test'
import { Box3, BufferAttribute, BufferGeometry, Mesh } from 'three'
import { acrossX, mirrored } from './mirror.js'
import { trimmed, trimmedGeometry } from './trimmed.js'

test('after a cut every point still knows its head', () => {
  // Two long triangles, one for each head. The cut goes through both.
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new BufferAttribute(new Float32Array([0, 0, 0, 0.1, 0, 0, 0, 0.1, 0, 0, 0, 0.01, 0.1, 0, 0.01, 0, 0.1, 0.01]), 3))
  geometry.setIndex([0, 1, 2, 3, 4, 5])
  geometry.userData.heads = Uint8Array.from([1, 1, 1, 2, 2, 2])
  const cut = trimmedGeometry(geometry, [[-10, 50], [-10, 200], [-10, 200]])
  const { position } = cut.attributes
  assert.ok(position.count > 6)
  assert.equal(cut.userData.heads.length, position.count)
  for (let i = 0; i < position.count; i++) assert.equal(cut.userData.heads[i], position.getZ(i) < 0.005 ? 1 : 2)
})

test('for the right arm the trunk is cut on that side, and the arm as on the left', () => {
  // A long flat piece from one side of the body to the other, as a rib pair is.
  const across = () => {
    const geometry = new BufferGeometry()
    geometry.setAttribute('position', new BufferAttribute(new Float32Array([-0.3, 0, 0, 0.3, 0, 0, 0.3, 0.1, 0, -0.3, 0.1, 0]), 3))
    geometry.setIndex([0, 1, 2, 0, 2, 3])
    const mesh = new Mesh(geometry)
    mesh.userData.partId = 'rib'
    return mesh
  }
  const trims = [{ parts: ['rib'], box: [[50, 200], [-10, 200], [-10, 200]] }]
  const sides = (mesh, right) => {
    const { min, max } = new Box3().setFromObject(trimmed(mesh, trims, right))
    return [min.x, max.x]
  }
  const near = (a, b) => a.forEach((v, i) => assert.ok(Math.abs(v - b[i]) < 1e-6, `${a} ${b}`))
  const rib = across()
  near(sides(rib, false), [0.05, 0.2])
  near(sides(rib, true), [acrossX(0.2), acrossX(0.05)])
  near(sides(rib, false), [0.05, 0.2]) // both are kept, neither takes the place of the other
  near(sides(mirrored(across(), 'right-upper-arm'), true), [acrossX(0.2), acrossX(0.05)])
})
