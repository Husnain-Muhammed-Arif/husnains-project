import { createContext, useContext, useEffect, useMemo } from 'react'
import { useGLTF } from '@react-three/drei'
import { Box3, BufferAttribute, Color, Mesh, Vector3 } from 'three'
import { acceleratedRaycast } from 'three-mesh-bvh'
import { ISOLATED, LYMPH_NODES } from '../data/organs.js'
import { armsOf, hasLayer, isMirrored, LAYERS, modelOf, onArm, PARTS, partById } from '../data/parts.js'
import { fetchFile, LATER, want } from './fetching.js'
import { markHeads } from './heads.js'
import { mirrored } from './mirror.js'
import { modelFile } from './modelFile.js'
import { makeRoom, roomFor } from './room.js'
import { joinSkin } from './seam.js'
import { indexed } from './tapIndex.js'
import { trimmed } from './trimmed.js'
import { forgetTwigs } from './Twigs.jsx'

const url = (region, layer) => modelFile(`${region}/${layer}.glb`)
// Which layer comes first when a region opens.
const RANK = Object.fromEntries(['bones', 'muscles', 'organs', 'arteries', 'veins', 'nerves', 'ligaments', 'skin'].map((id, i) => [id, i]))
// The files come through fetching.js, so the most wanted ones go first and a file that fails is tried again.
const here = new Set()
const ours = (loader) => {
  loader.load = (file, onLoad, _, onError) => {
    const done = (model) => {
      here.add(file)
      onLoad(model)
    }
    fetchFile(file).then((data) => loader.parse(data, '', done, onError)).catch(onError)
  }
}
// Are all files of these layers here?
export const allHere = (regions, layers) => regions.every((r) => layers.every((id) => !hasLayer(r, id) || here.has(url(modelOf(r), id))))
const useFile = (file) => useGLTF(file, true, true, ours)
const preload = (file, rank) => {
  want(file, rank)
  useGLTF.preload(file, true, true, ours)
}
// The regions with a folder of files. The home screen shows the hand with its own files, and the rest in one light shape.
const ALL = [...new Set(PARTS.map((p) => p.region))]
// The same, and the right arm, which uses the files of the left one.
const PLACES = [...ALL, ...onArm(ALL, 'right').filter(isMirrored)]
export const HAND = ['left-hand']
// The regions in view. Layers look here for what they should show.
export const Regions = createContext(HAND)
export const colorOf = Object.fromEntries(LAYERS.map((l) => [l.id, new Color(l.color)]))
// What each color blends into: muscle into tendon, bone into cartilage, and skin into the paler palm side.
// The vessels of the lungs have the color of the blood in them, so arteries there are blue and veins red.
export const BLEND = { bones: new Color('#bfd3cf'), muscles: new Color('#ece3d0'), skin: new Color('#efc4a8'), arteries: colorOf.veins, veins: colorOf.arteries }
// Organs have a color each. The files hold none.
const HEART = '#a94640', VALVE = '#eadfcb', AIR = '#bccfc6', LUNG = '#d9a0a0'
const ORGAN_COLOR = {
  ...Object.fromEntries(['right-atrium', 'left-atrium'].map((id) => [id, '#bd5d50'])),
  ...Object.fromEntries(['right-ventricle', 'left-ventricle', 'papillary-muscles-right', 'papillary-muscle-left'].map((id) => [id, HEART])),
  ...Object.fromEntries(['tricuspid-valve', 'mitral-valve', 'pulmonary-valve', 'aortic-valve'].map((id) => [id, VALVE])),
  ...Object.fromEntries(['trachea', 'main-bronchi', 'lobar-bronchi', 'segmental-bronchi-right', 'segmental-bronchi-left'].map((id) => [id, AIR])),
  'right-lung': LUNG, 'left-lung': LUNG, pleura: '#e8ddd2', pericardium: '#ecd9b8', esophagus: '#c98f68', thymus: '#d8b27c',
  stomach: '#cf9684', duodenum: '#d0a277', jejunum: '#dba094', ileum: '#c98d8a', appendix: '#c98a72',
  ...Object.fromEntries(['cecum', 'ascending-colon', 'transverse-colon', 'descending-colon', 'sigmoid-colon'].map((id) => [id, '#c9a184'])),
  rectum: '#c4957d', 'anal-canal': '#b87f72', 'urinary-bladder': '#dcae88',
  'taeniae-coli': '#eedbc4', liver: '#8c4437', gallbladder: '#6f9c5c', 'bile-ducts': '#8fae58', pancreas: '#e2c081', 'pancreatic-ducts': '#f3e7bf',
  spleen: '#824859', kidneys: '#9f4d3f', ureters: '#e6d3a3', 'suprarenal-glands': '#dcab52', 'greater-omentum': '#ecd48e', 'lesser-omentum': '#ecd48e',
  ...Object.fromEntries(LYMPH_NODES.map((id) => [id, '#86a85c'])),
}

// Lymph is not blood, so this vessel is not blue like the veins around it.
const PORTAL = new Color('#7d5cc4') // the veins that go to the liver first
const OWN_COLOR = {
  'thoracic-duct': new Color('#f1ead2'), 'spinal-cord': new Color('#efd9a4'), 'spinal-dura': new Color('#e9e2d0'), 'denticulate-ligaments': new Color('#e9e2d0'), 'filum-terminale': new Color('#e3dccb'), 'spinal-ganglia': new Color('#e0a63c'),
  ...Object.fromEntries(PARTS.filter((p) => p.group === 'Portal system').map((p) => [p.id, PORTAL])) }

preload(url('left-hand', 'bones'), 0)
// After the loading screen: the other regions, so they open without waiting.
const FILES = ALL.flatMap((region) => LAYERS.filter((l) => hasLayer(region, l.id)).map(({ id }) => ({ region, layer: id })))
const ROOM = roomFor({ touch: navigator.maxTouchPoints > 0, memory: navigator.deviceMemory })
export async function loadRest() {
  const rest = FILES.filter(({ region }) => !HAND.includes(region)).map(({ region, layer }) => url(region, layer))
  if (ROOM === Infinity) return rest.forEach((file) => preload(file, LATER))
  // On a weak phone they are only fetched, one by one. The browser keeps them, and they take no memory until they are opened.
  for (const file of rest) {
    want(file, LATER)
    await fetchFile(file).catch(() => {})
  }
}

// Forgets the regions that a weak phone has no room for. open: those in view.
const loaded = new Map() // the shapes of each file that has been opened
let used = []
export function keepRegions(open) {
  const next = makeRoom(used, [...new Set(open.map(modelOf))].filter((r) => !HAND.includes(r)), ROOM)
  used = next.used
  for (const { region, layer } of FILES) {
    if (!next.forget.includes(region)) continue
    const file = url(region, layer)
    useGLTF.clear(file)
    for (const node of Object.values(loaded.get(file) ?? {})) node.geometry?.dispose()
    loaded.delete(file)
    here.delete(file)
    forgetTwigs(region, layer)
  }
}

// The next file to get ready, with those that the organs or topics of this kind need first. done: the ones that are ready.
export function nextFile(kind, done) {
  const needed = new Set(ISOLATED.filter((o) => o.kind === kind).flatMap((o) => o.parts.map((id) => partById.get(id))).flatMap((p) => p.regions.map((r) => `${r} ${p.layer}`)))
  const left = FILES.filter((f) => !done.has(f))
  const first = left.find((f) => needed.has(`${f.region} ${f.layer}`))
  if (ROOM === Infinity) return first ?? left[0]
  // A weak phone gets only those ready, and only if there is room for all their regions.
  const regions = new Set([...needed].map((n) => n.split(' ')[0]).filter((r) => !HAND.includes(r)))
  return regions.size <= ROOM ? first : undefined
}
// Getting a whole layer ready takes a tenth of a second or more, and would stop the zoom into the model. So it is done
// before, one shape at a time, while the student looks at the menus. The same for vessels that are cut short beside an organ.
const TRIMS = ISOLATED.flatMap((o) => o.trim ?? [])
export function useReady({ region, layer }, onDone) {
  preload(url(region, layer), RANK[layer])
  const { nodes } = useFile(url(region, layer))
  loaded.set(url(region, layer), nodes)
  useEffect(() => {
    const jobs = Object.values(nodes).filter((n) => n.isMesh).flatMap((mesh) => [
      !mesh.geometry.userData.painted && (() => paint(mesh, layer)),
      ...TRIMS.filter((t) => t.parts.includes(mesh.userData.partId)).map((t) => () => trimmed(mesh, [t])),
    ]).filter(Boolean)
    let timer
    const next = () => {
      const start = performance.now()
      while (jobs.length && performance.now() - start < 6) jobs.shift()()
      if (!jobs.length) return onDone()
      timer = setTimeout(next, 16) // time for a picture
    }
    timer = setTimeout(next, 0)
    return () => clearTimeout(timer)
  }, [nodes, layer, onDone])
}

// Searches with the index of tapIndex.js.
Mesh.prototype.raycast = acceleratedRaycast

// The file stores how much of each point is tendon (or palm side). Turn that into a color.
function paint(mesh, layer) {
  const { geometry } = mesh
  if (geometry.userData.painted) return
  geometry.userData.painted = true
  indexed(geometry)
  markHeads(mesh)
  const weight = geometry.attributes.color
  if (!weight) return
  if (layer === 'skin') {
    // Green and blue together hold the nerve that feels this point: its place in SKIN_NERVES + 1, divided by 10.
    const nerve = Float32Array.from({ length: weight.count }, (_, i) => Math.round((weight.getY(i) + weight.getZ(i)) * 10))
    geometry.setAttribute('nerve', new BufferAttribute(nerve, 1))
  }
  const colors = colored(layer, weight.count, (i) => weight.getX(i), () => mesh.userData.partId)
  const own = OWN_COLOR[mesh.userData.partId]
  if (own) for (let i = 0; i < weight.count; i++) own.toArray(colors, i * 3)
  geometry.setAttribute('color', new BufferAttribute(colors, 3))
}

// The color of each point. weightOf: how much of it has the second color. partOf: its part, which only organs need.
export function colored(layer, count, weightOf, partOf) {
  const base = colorOf[layer]
  const colors = new Float32Array(count * 3)
  const c = new Color()
  for (let i = 0; i < count; i++) {
    if (layer === 'organs') c.set(ORGAN_COLOR[partOf(i)])
    else c.lerpColors(base, BLEND[layer] ?? base, weightOf(i))
    c.toArray(colors, i * 3)
  }
  return colors
}

const SHOULDER = 'left-upper-arm'
const ARMPIT = 'skin-armpit' // the chest has only its own half of it, so that of the arm is shown too
const isTrunk = (region) => !armsOf([region]).length
const aloneOf = ({ userData: { alone } }) => (alone === true ? HAND : (alone?.split(',') ?? []))

// Worked out once for each choice of regions.
const seams = new Map()
function joinedSkin(arm, trunk) {
  const key = [...arm, ...trunk].map((m) => m.uuid).join()
  if (!seams.has(key)) seams.set(key, joinSkin(arm, trunk))
  return seams.get(key)
}

// The shapes of this layer, in the regions in view or in those given. A region without this layer adds nothing.
// oneArm on the list of regions: a topic about one arm. Then the chest shows nothing of the other shoulder.
export function useLayer(layer, given) {
  const inView = useContext(Regions)
  const open = given ?? inView
  const wanted = PLACES.map((region) => open.includes(region) && hasLayer(region, layer))
  // All at once, because React stops at the first one that is not there yet.
  PLACES.forEach((region, i) => wanted[i] && preload(url(modelOf(region), layer), RANK[layer]))
  // React wants the same number of files every time. For a region that is not needed it is one that is there anyway.
  const files = PLACES.map((region, i) => useFile(wanted[i] ? url(modelOf(region), layer) : url('left-hand', 'bones')).nodes)
  return useMemo(() => {
    const inTrunk = new Set() // the parts of the right shoulder that the chest or back shows already
    const shown = files.map((nodes, i) => {
      if (!wanted[i]) return []
      const region = PLACES[i]
      loaded.set(url(modelOf(region), layer), nodes)
      const right = isMirrored(region)
      const beside = right ? open.filter(isMirrored).map(modelOf) : open
      // alone: a piece that these other regions have too. It is shown only when none of them is open.
      const shoulder = (n) => isTrunk(region) && partById.get(n.userData.partId).region === SHOULDER
      const rightShoulder = (n) => shoulder(n) && !aloneOf(n).includes(SHOULDER)
      const meshes = Object.values(nodes).filter((n) => n.isMesh && !(open.oneArm && shoulder(n)) && !aloneOf(n).some((r) => beside.includes(r)))
      meshes.forEach((m) => {
        m.userData.region = modelOf(region)
        paint(m, layer)
        if (rightShoulder(m) && m.userData.partId !== ARMPIT) inTrunk.add(m.userData.partId)
      })
      return right ? meshes.filter((m) => !inTrunk.has(m.userData.partId)).map((m) => mirrored(m, region)) : meshes
    })
    // The skin of the right arm against that of the trunk.
    const at = PLACES.indexOf('right-upper-arm')
    if (layer === 'skin' && shown[at].length && inTrunk.size) shown[at] = joinedSkin(shown[at], shown.filter((_, i) => isTrunk(PLACES[i])).flat())
    return shown.flat()
  }, [...files, layer, open.join(), open.oneArm]) // eslint-disable-line react-hooks/exhaustive-deps
}

// Moves the middle of the hand to the middle of the scene. The same for every region, so all of them fit together.
export function useCentre() {
  const bones = useLayer('bones', HAND)
  return useMemo(() => {
    const hand = new Box3()
    bones
      .filter((b) => !['radius', 'ulna'].includes(b.userData.partId))
      .forEach((b) => hand.expandByObject(b))
    return hand.getCenter(new Vector3()).negate()
  }, [bones])
}
