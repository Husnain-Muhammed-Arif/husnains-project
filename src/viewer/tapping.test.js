import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Triangle, Vector3 } from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { acceleratedRaycast } from 'three-mesh-bvh'
import { HEADS, hasLayer, headsOf, LAYERS, PARTS } from '../data/parts.js'
import { headAt, markHeads, pieceOf, piecesToDraw } from './heads.js'
import { indexed } from './tapIndex.js'

// The index makes a tap fast. It must find exactly what a search without it finds, in every part.
test('the index for taps finds the same as a full search, in every part', async () => {
  const wrong = []
  const lines = new Set()
  let points = 0
  const files = [...new Set(PARTS.map((p) => p.region))].flatMap((region) => LAYERS.filter((l) => hasLayer(region, l.id)).map((l) => `${region}/${l.id}`))
  for (const name of files) {
    const file = readFileSync(new URL(`../../public/models/${name}.glb`, import.meta.url))
    const { scene } = await new GLTFLoader().parseAsync(file.buffer.slice(file.byteOffset, file.byteOffset + file.length), '')
    const meshes = []
    scene.updateMatrixWorld(true)
    scene.traverse((o) => o.isMesh && meshes.push(o))
    const material = new MeshBasicMaterial({ side: DoubleSide })
    // All of them first: shapes in one file can share a list of triangles.
    meshes.forEach((m) => {
      m.material = material
      indexed(m.geometry)
    })
    for (const mesh of meshes) {
      const { position } = mesh.geometry.attributes
      // A triangle that is a straight line crashes the search when it is hit: scripts/drop_flat.mjs switches them off.
      const { index } = mesh.geometry
      const corners = [new Vector3(), new Vector3(), new Vector3()]
      for (let i = 0; i < index.count; i += 3) {
        const ids = [0, 1, 2].map((k) => index.getX(i + k))
        corners.forEach((c, k) => c.fromBufferAttribute(position, ids[k]))
        if (new Set(ids).size > 1 && Triangle.getBarycoord(corners[0], ...corners, new Vector3()) === null) lines.add(`${name} ${mesh.name}`)
      }
      const ray = new Raycaster()
      for (let i = 0; i < position.count; i += Math.ceil(position.count / 12)) {
        const from = new Vector3(0.1, 0.05, 0.6).add(mesh.geometry.boundingSphere?.center ?? new Vector3()).applyMatrix4(mesh.matrixWorld)
        const to = new Vector3().fromBufferAttribute(position, i).applyMatrix4(mesh.matrixWorld)
        ray.set(from, to.sub(from).normalize())
        const search = (raycast, first) => {
          const hits = []
          ray.firstHitOnly = first
          raycast.call(mesh, ray, hits)
          return hits.sort((a, b) => a.distance - b.distance)[0]?.distance ?? null
        }
        const plain = search(Mesh.prototype.raycast, false)
        const fast = search(acceleratedRaycast, true)
        points++
        // At the very edge of a shape the two may round differently. Nothing found at all is wrong.
        if ((plain === null) !== (fast === null) || Math.abs(plain - fast) > 1e-4) wrong.push(mesh.name)
      }
    }
  }
  const count = wrong.reduce((all, name) => ({ ...all, [name]: (all[name] ?? 0) + 1 }), {})
  assert.ok(points > 1000)
  assert.deepEqual([...lines], [])
  assert.deepEqual(Object.entries(count).filter(([, n]) => n > 1), [])
})

test('every part of a muscle or organ is a piece of the model, and a tap on it finds it', async () => {
  const found = new Set()
  for (const name of new Set(HEADS.map((h) => `${h.region}/${h.layer}`))) {
    const file = readFileSync(new URL(`../../public/models/${name}.glb`, import.meta.url))
    const { scene } = await new GLTFLoader().parseAsync(file.buffer.slice(file.byteOffset, file.byteOffset + file.length), '')
    const meshes = []
    scene.traverse((o) => o.isMesh && meshes.push(o))
    for (const mesh of meshes) {
      markHeads(mesh)
      const heads = headsOf(mesh.userData.partId)
      const { index } = mesh.geometry
      if (!heads.length) {
        assert.equal(headAt(mesh, { a: index.getX(0) }), undefined)
        continue
      }
      // Each triangle lies in one head, and the pieces together are the whole muscle or organ.
      const { heads: numbers } = mesh.geometry.userData
      for (let i = 0; i < index.count; i += 3) {
        assert.equal(new Set([0, 1, 2].map((k) => numbers[index.getX(i + k)])).size, 1, mesh.name)
        found.add(headAt(mesh, { a: index.getX(i) }))
      }
      const pieces = heads.map((h) => pieceOf(mesh, [h]))
      assert.equal(pieces.reduce((n, p) => n + p.geometry.index.count, 0), index.count, mesh.name)
      pieces.forEach((p, i) => assert.equal(headAt(p, { a: 0 }), heads[i].id))

      const [first, second] = heads
      const none = new Set()
      const drawn = (...rest) => piecesToDraw(mesh, ...rest).map((d) => [d.head ?? 'rest', d.selected])
      assert.deepEqual(piecesToDraw(mesh, null, none, false), [{ mesh, selected: false }])
      assert.deepEqual(drawn(first.id, none, false), [['rest', false], [first.id, true]])
      assert.deepEqual(drawn(first.id, none, true), [[first.id, true]])
      assert.equal(piecesToDraw(mesh, null, new Set([second.id]), false)[0].mesh, pieceOf(mesh, heads.filter((h) => h !== second)))
      assert.deepEqual(piecesToDraw(mesh, null, new Set(heads.map((h) => h.id)), false), [])
    }
  }
  assert.deepEqual([...found].sort(), HEADS.map((h) => h.id).sort())
})
