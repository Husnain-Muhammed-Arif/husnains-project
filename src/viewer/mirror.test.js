import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { Box3, BufferAttribute, BufferGeometry, Mesh, Raycaster, Vector3 } from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { acceleratedRaycast } from 'three-mesh-bvh'
import { armsOf, hasLayer, isIn, LAYERS, modelOf, onArm, partById, PARTS, sideIn } from '../data/parts.js'
import { areasOf, besidePart, regionById, regionsFor } from '../data/regions.js'
import { frameView } from './framing.js'
import { acrossX, isTurned, mirrored } from './mirror.js'
import { joinSkin } from './seam.js'
import { indexed } from './tapIndex.js'

const ARM = ['left-upper-arm', 'left-hand']
const RIGHT = ['right-upper-arm', 'right-hand']

async function shapesOf(region, layer) {
  const file = readFileSync(new URL(`../../public/models/${region}/${layer}.glb`, import.meta.url))
  const { scene } = await new GLTFLoader().parseAsync(file.buffer.slice(file.byteOffset, file.byteOffset + file.length), '')
  const meshes = []
  scene.traverse((o) => o.isMesh && meshes.push(o))
  meshes.forEach((m) => indexed(m.geometry))
  return meshes
}

test('the right arm has every part and layer of the left one', () => {
  assert.deepEqual(onArm(ARM, 'right'), RIGHT)
  assert.deepEqual(onArm(RIGHT, 'left'), ARM)
  assert.deepEqual(onArm(['chest', ...RIGHT], 'right'), ['chest', ...RIGHT])
  RIGHT.forEach((region, i) => {
    assert.equal(modelOf(region), ARM[i])
    assert.ok(regionById.get(region).ready)
    for (const l of LAYERS) assert.equal(hasLayer(region, l.id), hasLayer(ARM[i], l.id))
    for (const p of PARTS) assert.equal(isIn(p, [region]), isIn(p, [ARM[i]]), p.id)
  })
})

test('a part opens in the arm that is open, and never in the other one', () => {
  for (const p of PARTS.filter((x) => x.region === 'left-hand')) {
    assert.deepEqual(armsOf(regionsFor([p.id], ['right-upper-arm'])), ['right'], p.id)
    assert.deepEqual(armsOf(regionsFor([p.id], ['left-upper-arm'], 'right')), ['left'], p.id)
    assert.deepEqual(armsOf(regionsFor([p.id], ['chest'], 'right')), ['right'], p.id)
    assert.deepEqual(armsOf(regionsFor([p.id])), ['left'], p.id)
  }
  assert.deepEqual(regionsFor(['humerus'], ['right-hand', 'chest']), ['right-upper-arm', 'right-hand', 'chest'])
  assert.deepEqual(regionsFor(['median-nerve'], ['right-hand']), ['right-hand'])
  assert.deepEqual(regionsFor(['humerus'], [...ARM, ...RIGHT]), [...ARM, ...RIGHT])
  const beside = besidePart(partById.get('scaphoid'), ['right-hand'])
  assert.ok(beside.length > 10 && beside.every((p) => p.region === 'left-hand'))
})

test('the title names the side, and the views name it when both arms are open', () => {
  const scaphoid = partById.get('scaphoid')
  assert.equal(sideIn(scaphoid, ['left-hand']), 'Left')
  assert.equal(sideIn(scaphoid, ['right-hand', 'chest']), 'Right')
  assert.equal(sideIn(scaphoid, ['left-hand', 'right-hand']), null)
  assert.equal(sideIn(partById.get('clavicle'), ['right-upper-arm', 'chest']), null) // the chest has both
  assert.deepEqual(areasOf(RIGHT).map((a) => a.name), ['whole arm', 'upper arm', 'forearm', 'hand'])
  assert.deepEqual(areasOf([...ARM, ...RIGHT]).map((a) => a.name), ['both arms', 'left upper arm', 'left forearm', 'left hand', 'right upper arm', 'right forearm', 'right hand'])
})

test('a turned shape is the left one across the middle of the body, and a tap finds it there', async () => {
  Mesh.prototype.raycast = acceleratedRaycast
  for (const left of await shapesOf('left-hand', 'bones')) {
    const right = mirrored(left, 'right-hand')
    assert.equal(mirrored(left, 'right-hand'), right)
    assert.ok(isTurned(right) && right.geometry === left.geometry && right.userData.partId === left.userData.partId)
    const [a, b] = [left, right].map((m) => new Box3().setFromObject(m))
    assert.ok(Math.abs(acrossX(a.min.x) - b.max.x) < 1e-6 && Math.abs(a.min.y - b.min.y) < 1e-6 && b.max.x < 0)
    assert.ok(Math.abs(acrossX(acrossX(a.min.x)) - a.min.x) < 1e-12)
    // From the front and from behind, at the same distance as on the left.
    const middle = a.getCenter(new Vector3())
    for (const z of [1, -1]) {
      const far = (m, x) => new Raycaster(new Vector3(x, middle.y, middle.z + z), new Vector3(0, 0, -z)).intersectObject(m)[0]?.distance
      const [l, r] = [far(left, middle.x), far(right, acrossX(middle.x))]
      assert.ok(l === undefined ? r === undefined : Math.abs(l - r) < 1e-5, left.userData.partId)
    }
  }
})

test('the camera looks at the right hand as it does at the left one, from the other side', async () => {
  const left = await shapesOf('left-hand', 'bones')
  const right = left.map((m) => mirrored(m, 'right-hand'))
  const hand = new Box3()
  left.filter((m) => !['radius', 'ulna'].includes(m.userData.partId)).forEach((m) => hand.expandByObject(m))
  const centre = hand.getCenter(new Vector3()).negate()
  const across = ([x, y, z]) => [acrossX(x - centre.x) + centre.x, y, z]
  const size = { width: 1000, height: 800 }
  const lunate = (list) => list.find((m) => m.userData.partId === 'lunate')
  for (const [view, focus] of [[{ side: 'lateral', area: 'forearm' }], [{ side: 'palm', area: 'close', near: [250, 800, 100] }], [{ focus: 'lunate', close: true }, true]]) {
    const [a, b] = [left, right].map((bones, i) => frameView(view, { mesh: focus && lunate(bones), bones, centre }, size, i === 1))
    for (const k of ['position', 'target']) across(a[k]).forEach((v, i) => assert.ok(Math.abs(v - b[k][i]) < 1e-4, `${JSON.stringify(view)} ${k}`))
  }
})

test('the skin of the right arm meets that of the trunk, and hardly moves for it', async () => {
  const arm = (await shapesOf('left-upper-arm', 'skin')).filter((m) => !m.userData.alone && /arm/.test(m.userData.partId)).map((m) => mirrored(m, 'right-upper-arm'))
  const trunk = (await shapesOf('chest', 'skin')).filter((m) => m.userData.alone !== 'left-upper-arm')
  assert.deepEqual(arm.map((m) => m.userData.partId).sort(), ['skin-arm-back', 'skin-arm-front', 'skin-armpit'])
  const joined = joinSkin(arm, trunk)
  // At one corner of the arm the edge runs along the skin for a centimetre. Elsewhere it is less than a millimetre.
  let most = 0
  arm.forEach((m, k) => {
    const [a, b] = [m, joined[k]].map((x) => x.geometry.attributes.position)
    for (let i = 0; i < a.count; i++) most = Math.max(most, Math.hypot(a.getX(i) - b.getX(i), a.getY(i) - b.getY(i), a.getZ(i) - b.getZ(i)))
  })
  assert.ok(most > 0.0005 && most < 0.0105, `${most * 1000} mm`)
  // No slit: from outside, a line into the seam at the front and back of the shoulder always finds skin nearby.
  const edge = trunk.find((m) => m.userData.partId === 'skin-shoulder')
  const low = new Box3().setFromObject(edge).min.y
  let checked = 0
  for (const z of [1, -1]) {
    for (let x = -0.21; x < -0.185; x += 0.0007) {
      for (let y = low - 0.004; y < low + 0.012; y += 0.0005) {
        const hit = new Raycaster(new Vector3(x, y, z), new Vector3(0, 0, -z)).intersectObjects([...joined, ...trunk])[0]
        checked++
        assert.ok(hit && (hit.point.z - 0.055) * z > 0.01, `${x} ${y} ${z}: ${hit?.point.z}`)
      }
    }
  }
  assert.ok(checked > 1000)
})

test('every shape has only one place, so turning it changes nothing for the left arm', () => {
  const geometry = new BufferGeometry().setAttribute('position', new BufferAttribute(new Float32Array([0.1, 0, 0, 0.2, 0, 0, 0.1, 1, 0]), 3))
  const left = new Mesh(geometry)
  mirrored(left, 'right-hand')
  assert.equal(left.scale.x, 1)
  assert.equal(left.position.x, 0)
})
