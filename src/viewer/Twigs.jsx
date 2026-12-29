import { useContext, useEffect, useLayoutEffect, useState } from 'react'
import { useThree } from '@react-three/fiber'
import { BufferAttribute, BufferGeometry, MeshBasicMaterial, MeshStandardMaterial } from 'three'
import { isMirrored, LAYERS, modelOf, partById } from '../data/parts.js'
import { useQuality } from '../settings/useSettings.js'
import { glowing } from './heads.js'
import { TURNED } from './mirror.js'
import { modelFile } from './modelFile.js'
import { Regions } from './models.js'
import { indexed } from './tapIndex.js'
import { tubes, unpack } from './twigFile.js'

// The small branches, drawn by scripts/grow_twigs.py. They show the general pattern and are not from a real arm,
// so they are never a part of their own: a tap on one selects the vessel or nerve it comes from.
const cannotTap = () => null
export const SHINE = 0.5 // how strongly a selected vessel or nerve shines through what covers it
const files = {}
// file: the region and the layer, such as left-hand/twigs-veins
const load = (file) =>
  (files[file] ??= fetch(modelFile(`${file}.bin`))
    .then((r) => {
      if (!r.ok) throw new Error(`No small branches: ${r.status}`)
      return r.arrayBuffer()
    })
    .then(unpack)
    .catch((error) => {
      delete files[file] // so it can be tried again
      throw error
    }))

// Branches that look the same share one material. That saves a phone much work for every picture.
const looks = {}
const lookOf = (color, glow, opacity, pure = false) =>
  (looks[`${color} ${glow} ${opacity}`] ??= new MeshStandardMaterial({
    color,
    emissive: color,
    emissiveIntensity: glow,
    roughness: 0.5,
    transparent: opacity < 1,
    opacity,
    toneMapped: !pure,
  }))
// The vessels of the lungs have the color of the blood in them, as in models.js: arteries there are blue, veins red.
const color = (id) => LAYERS.find((l) => l.id === id).color
const bloodColor = { arteries: color('veins'), veins: color('arteries') }
let shining = null
const shineOf = (color) =>
  (shining ??= new MeshBasicMaterial({ color, transparent: true, opacity: SHINE, toneMapped: false, depthTest: false, depthWrite: false }))

const pause = () => new Promise((resolve) => setTimeout(resolve))

function geometryOf({ position, normal, index }) {
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new BufferAttribute(position, 3))
  geometry.setAttribute('normal', new BufferAttribute(normal, 3))
  geometry.setIndex(new BufferAttribute(index, 1))
  return geometry
}

// All branches of a layer in one shape, because every shape apart costs a phone time in every picture.
// pieces: which triangles belong to which part. taps: a shape of its own for each part, never drawn, to find a tap.
async function build(file, fine, stopped) {
  const pieces = []
  const taps = []
  const made = []
  let points = 0
  let start = 0
  // Made a few at a time, so the model keeps moving meanwhile.
  for (const group of await load(file)) {
    const main = group.level === 'main'
    if (!main && !fine) continue
    if (stopped()) return null
    const tube = tubes(group, main ? 5 : 3, main ? 1 : fine)
    // Only the thicker branches can be tapped. The fine web covers the muscles, and these must stay easy to tap.
    if (main) {
      const geometry = geometryOf(tube)
      indexed(geometry)
      taps.push({ partId: group.partId, skin: group.skin, geometry })
    }
    made.push({ ...tube, points })
    pieces.push({ partId: group.partId, skin: group.skin, start, count: tube.index.length })
    points += tube.position.length / 3
    start += tube.index.length
    await pause()
  }
  const all = { position: new Float32Array(points * 3), normal: new Float32Array(points * 3), index: new Uint32Array(start) }
  made.forEach((tube, i) => {
    all.position.set(tube.position, tube.points * 3)
    all.normal.set(tube.normal, tube.points * 3)
    for (let k = 0; k < tube.index.length; k++) all.index[pieces[i].start + k] = tube.index[k] + tube.points
  })
  const geometry = geometryOf(all)
  // The same points once more, for the selected part only.
  const over = new BufferGeometry()
  over.setAttribute('position', geometry.attributes.position)
  over.setAttribute('normal', geometry.attributes.normal)
  over.setIndex(geometry.index)
  // And for the home screen: first those on the muscles, then those just under the skin, which are last in the file.
  const plain = new BufferGeometry()
  plain.setAttribute('position', geometry.attributes.position)
  plain.setAttribute('normal', geometry.attributes.normal)
  plain.setIndex(geometry.index)
  const under = pieces.find((p) => p.skin)?.start ?? start
  plain.addGroup(0, under, 0)
  plain.addGroup(under, start - under, 1)
  return { geometry, over, plain, pieces, taps }
}

// The last one of each file is kept, for when the student hides and shows it again.
const kept = {}
// The region is no longer in use, and a weak phone needs the room. See keepRegions in models.js.
export function forgetTwigs(region, layer) {
  const file = `${region}/twigs-${layer}`
  if (!kept[file]) return
  const { geometry, over, plain, taps } = kept[file]
  for (const g of [geometry, over, plain, ...taps.map((t) => t.geometry)]) g.dispose()
  delete kept[file]
  delete files[file]
}
// The left and right arm have the same branches, so they wait for the same work. It stops when nobody waits any more.
const underway = {}
function buildOnce(file, fine) {
  const key = `${file} ${fine}`
  const work = (underway[key] ??= { waiting: 0 })
  work.waiting++
  work.made ??= build(file, fine, () => work.waiting === 0)
    .then((made) => made && (kept[file] = { ...made, fine }))
    .finally(() => underway[key] === work && delete underway[key])
  const stop = () => {
    work.waiting--
    if (work.waiting === 0 && underway[key] === work) delete underway[key]
  }
  return [work.made, stop]
}
function useBranches(region, layer, fine) {
  const file = `${modelOf(region)}/twigs-${layer}`
  const [branches, setBranches] = useState(kept[file]?.fine === fine ? kept[file] : null)
  useEffect(() => {
    if (kept[file]?.fine === fine) return setBranches(kept[file])
    let stopped = false
    const [made, stop] = buildOnce(file, fine)
    made
      .then((all) => all && !stopped && setBranches(all))
      .catch((error) => console.warn(error)) // the hand itself works without them
    return () => {
      stopped = true
      stop()
    }
  }, [file, fine])
  return branches
}

// For the home screen: the branches of a layer, in materials that Backdrop.jsx fades along with that layer.
// materials: for those on the muscles, and for those just under the skin.
export function PlainTwigs({ region, layer, materials, renderOrder, visible }) {
  const branches = useBranches(region, layer.id, useQuality().twigs)
  const invalidate = useThree((s) => s.invalidate)
  useEffect(() => invalidate(), [branches, invalidate])
  if (!branches) return null
  return (
    <mesh name="twigs" visible={visible} geometry={branches.plain} material={materials} renderOrder={renderOrder} {...(isMirrored(region) && TURNED)} dispose={null} raycast={cannotTap} />
  )
}

// underSkin: also those just under the skin. Without skin they would hang in the air, up to 2 cm from the muscles.
// Those of the selected part always show, because they tell which skin it reaches.
export default function Twigs({ region, layer, state, underSkin, hiddenParts, selectedId, selectedColor, locked, onSelect }) {
  const { twigs } = useQuality()
  const branches = useBranches(region, layer.id, twigs)
  const invalidate = useThree((s) => s.invalidate)
  // The back and the pelvis share muscles with their neighbours. If one is open, it has the branches on them already.
  const open = useContext(Regions).map(modelOf)
  const twice = (id) => ['back', 'pelvis'].includes(region) && partById.get(id).region !== region && open.includes(partById.get(id).region)
  const faded = state === 'faded'
  const materials = [
    lookOf(layer.color, 0.12, faded ? 0.22 : selectedId ? 0.3 : 1),
    lookOf(selectedColor, 0.7, 1, true), // the branches of the selected part. They are thin, so they glow more
    lookOf(bloodColor[layer.id] ?? layer.color, 0.12, faded ? 0.22 : selectedId ? 0.3 : 1), // of the vessels of the lungs
  ]
  useLayoutEffect(() => {
    if (!branches) return
    const { geometry, over, pieces } = branches
    geometry.clearGroups()
    over.clearGroups()
    for (const { partId, skin, start, count } of pieces) {
      if (hiddenParts.has(partId) || twice(partId) || (skin && !underSkin && partId !== selectedId)) continue
      const look = partId === selectedId ? 1 : partById.get(partId).group.startsWith('Pulmonary ') ? 2 : 0
      if (look === 1) over.addGroup(start, count, 0)
      const last = geometry.groups.at(-1)
      if (last?.materialIndex === look && last.start + last.count === start) last.count += count
      else geometry.addGroup(start, count, look)
    }
    invalidate()
  }, [branches, hiddenParts, selectedId, underSkin, invalidate, open.join()]) // eslint-disable-line react-hooks/exhaustive-deps
  if (!branches) return null
  return (
    <group {...(isMirrored(region) && TURNED)}>
      <mesh
        name={`twigs ${layer.id}`}
        geometry={branches.geometry}
        material={materials}
        matrixAutoUpdate={false}
        dispose={null}
        raycast={cannotTap}
        renderOrder={faded || selectedId ? 1 : 0}
      />
      {selectedId && partById.get(selectedId).layer === layer.id && (
        <mesh geometry={branches.over} material={[shineOf(selectedColor)]} matrixAutoUpdate={false} dispose={null} raycast={cannotTap} renderOrder={5} />
      )}
      {branches.taps
        .filter(({ partId, skin }) => !hiddenParts.has(partId) && !twice(partId) && (partId === selectedId || !(faded || (skin && !underSkin))))
        .map(({ partId, skin, geometry }) => (
          <mesh
            key={`${partId} ${skin}`}
            name={`twig ${partId}`}
            visible={false}
            geometry={geometry}
            material={materials[0]}
            matrixAutoUpdate={false}
            dispose={null}
            onClick={(e) => {
              e.stopPropagation()
              if (!locked && e.delta <= 6) onSelect(glowing(e)?.object.name ?? partId)
            }}
          />
        ))}
    </group>
  )
}
