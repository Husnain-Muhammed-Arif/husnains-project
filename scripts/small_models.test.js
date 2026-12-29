import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import test from 'node:test'
import { Box3, Triangle, Vector3 } from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three-stdlib' // the one that drei uses in the app
import { small } from './small_models.mjs'

const folder = new URL('../public/models/', import.meta.url)
async function shapes(file) {
  const loader = new GLTFLoader()
  loader.setMeshoptDecoder(typeof MeshoptDecoder === 'function' ? MeshoptDecoder() : MeshoptDecoder)
  const { scene } = await loader.parseAsync(file.buffer.slice(file.byteOffset, file.byteOffset + file.length), '')
  const found = []
  scene.traverse((o) => o.isMesh && found.push(o))
  return found
}
// surface: in square mm. real: the triangles that have a surface.
function measure({ geometry: { index, attributes: { position } } }) {
  const corners = [new Vector3(), new Vector3(), new Vector3()]
  const spot = new Vector3()
  let surface = 0, real = 0
  for (let i = 0; i < index.count; i += 3) {
    corners.forEach((c, k) => c.fromBufferAttribute(position, index.getX(i + k)))
    if (Triangle.getBarycoord(corners[0], ...corners, spot) === null) continue
    real++
    surface += new Triangle(...corners).getArea() * 1e6
  }
  return { surface, real, box: new Box3().setFromBufferAttribute(position) }
}

test('the small model files that go online have the same shapes as the exact ones', async () => {
  let before = 0, after = 0
  for (const name of readdirSync(folder, { recursive: true }).filter((f) => f.endsWith('.glb'))) {
    const exact = readFileSync(new URL(name.replaceAll('\\', '/'), folder))
    const packed = small(exact)
    before += exact.length
    after += packed.length
    const [old, now] = [await shapes(exact), await shapes(packed)]
    assert.deepEqual(now.map((m) => [m.name, m.userData]), old.map((m) => [m.name, m.userData]), name)
    old.forEach((m, i) => {
      const [a, b] = [measure(m), measure(now[i])]
      const what = `${name} ${m.name}`
      assert.equal(now[i].geometry.index.count / 3, b.real, `${what}: a triangle without surface`)
      assert.ok(a.real - b.real <= 12, `${what}: ${a.real - b.real} triangles gone`)
      assert.ok(Math.abs(a.surface - b.surface) < a.surface * 0.002, `${what}: surface ${a.surface} became ${b.surface}`)
      for (const side of ['min', 'max']) assert.ok(a.box[side].distanceTo(b.box[side]) < 0.000004, `${what}: moved`)
      assert.deepEqual(Object.keys(now[i].geometry.attributes), Object.keys(m.geometry.attributes), what)
    })
  }
  assert.ok(after < before * 0.35, `${after} of ${before} bytes`)
})
