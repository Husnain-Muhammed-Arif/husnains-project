import { Suspense, use, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { Group, Mesh, MeshStandardMaterial } from 'three'
import { hasLayer, LAYERS as ALL_LAYERS, modelOf } from '../data/parts.js'
import { TWIG_LAYERS, TWIG_REGIONS } from '../data/twigs.js'
import { HOME_LAYERS, STAGES } from '../home/stages.js'
import { createWatch, SLOW } from '../settings/quality.js'
import { tookLong, useQuality } from '../settings/useSettings.js'
import { LIGHT, loadHome } from './homeModel.js'
import { HAND, nextFile, useLayer, useReady } from './models.js'
import { skinSurface } from './skinSurface.js'
import { PlainTwigs } from './Twigs.jsx'

const LAYERS = ALL_LAYERS.filter((l) => HOME_LAYERS.includes(l.id))
// The pieces of the model: each layer of the hand with its own files, and of the other regions as one light shape.
// Each fades by itself, because the next screen may show only some regions.
const PIECES = [...HAND, ...LIGHT].flatMap((region) => LAYERS.filter((l) => hasLayer(region, l.id) && !(LIGHT.includes(region) && l.id === 'ligaments')).map((layer) => ({ key: `${region} ${layer.id}`, region, layer })))
const UNDER_SKIN = 'under the skin' // how much the branches just under the skin show, from 0 to 1
const SKIN = PIECES.filter((p) => p.layer.id === 'skin').map((p) => p.key)
const HOLD = 4.5 // seconds that each stage stays
// The skin ends at the neck and the hips until the next regions are there. So bones and muscles stay in view under it.
const underSkin = (region, id) => region !== HAND && ['bones', 'muscles'].includes(id)
const FADE = 1.4 // seconds to change to the next one
const BONES = STAGES.findIndex((s) => s.id === 'bones')
const LEAVE = 0.8 // the same, when the student leaves the home screen
const SPEED = 0.13 // radians a second: one turn takes about 48 seconds
const LEVEL = { shown: 1, faded: 0.22 } // how solid a layer is on the other screens
const ORDER = ['organs', 'bones', 'ligaments', 'arteries', 'veins', 'nerves', 'muscles', 'skin'] // drawn from the inside out
const OVER_VESSELS = ORDER.indexOf('nerves') + 0.5
const noTap = () => null

export const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

// The graphics card needs about a second to prepare the surfaces of the normal model. That would stop the camera in the
// middle of its flight, so they are prepared here, while the loading screen is in view. The materials are the same as in
// Viewer.jsx, and are kept, or the card would forget them again. Each choice of graphics has its own.
const prepared = new WeakMap() // for each graphics card: { all, ready } of each choice of graphics
const pause = () => new Promise((resolve) => setTimeout(resolve, 0))

async function prepare({ gl, scene, camera }, groups, quality) {
  const done = prepared.get(gl) ?? new Map()
  const first = done.size === 0
  const all = new Group()
  const kinds = new Set()
  for (const { layer, group, material } of Object.values(groups)) {
    if (kinds.has(layer)) continue // the same surface as in another region
    kinds.add(layer)
    const { geometry } = group.children[0]
    // Solid, stepped back while another part is selected, and faded.
    for (const [transparent, receiveShadow] of layer === 'skin' ? [[false, false], [true, false]] : [[false, true], [true, true], [true, false]]) {
      const copy = new MeshStandardMaterial({ vertexColors: material.vertexColors, transparent })
      copy.onBeforeCompile = material.onBeforeCompile
      copy.customProgramCacheKey = material.customProgramCacheKey
      const mesh = new Mesh(geometry, copy)
      mesh.receiveShadow = receiveShadow
      all.add(mesh)
    }
  }
  const mine = { all, ready: false }
  prepared.set(gl, done.set(quality, mine))
  await gl.compileAsync(all, camera, scene)
  // Each layer is drawn once, so its shapes are on the graphics card before they are needed.
  for (const id of first ? ORDER : []) {
    await pause()
    drawLayers({ gl, scene, camera }, groups, [id])
  }
  await pause()
  const times = [1, 2, 3, 4].map(() => drawLayers({ gl, scene, camera }, groups, START))
  gl.render(scene, camera) // back to what was in view
  mine.ready = true
  return Math.min(...times.slice(1))
}

// Draws one picture at once, and returns how many milliseconds it took.
function drawNow({ gl, scene, camera }) {
  const start = performance.now()
  gl.render(scene, camera)
  const context = gl.getContext()
  // Asking for one point of the picture waits until all of it is done.
  context.readPixels(0, 0, 1, 1, context.RGBA, context.UNSIGNED_BYTE, new Uint8Array(4))
  return performance.now() - start
}

// The same with these layers, whatever is in view.
const START = LAYERS.filter((l) => l.start === 'shown').map((l) => l.id)
function drawLayers(state, groups, ids) {
  const all = Object.entries(groups)
  const before = all.map(([, { group, material }]) => [group.visible, material.opacity])
  for (const [, { layer, group, material }] of all) {
    group.visible = ids.includes(layer)
    material.opacity = 1
    group.children.forEach((m) => (m.frustumCulled = false))
  }
  const time = drawNow(state)
  all.forEach(([, { group, material }], i) => {
    ;[group.visible, material.opacity] = before[i]
    group.children.forEach((m) => (m.frustumCulled = true))
  })
  return time
}

function HandLayer(props) {
  const meshes = useLayer(props.layer.id, HAND)
  return <BackdropLayer {...props} meshes={meshes} />
}

function LightLayer(props) {
  const { region, layer } = props
  const shapes = use(loadHome(layer.id))
  const meshes = useMemo(() => [{ geometry: shapes.get(region), userData: { partId: region } }], [shapes, region])
  return <BackdropLayer {...props} meshes={meshes} />
}

// One material for the whole layer, so fading it is a single change.
function BackdropLayer({ id, region, layer, meshes, groups, pores, withTwigs, showTwigs, onLayer }) {
  const material = useMemo(() => {
    const skin = layer.id === 'skin'
    const painted = Boolean(meshes[0].geometry.attributes.color)
    const m = new MeshStandardMaterial({
      vertexColors: painted,
      color: painted ? '#ffffff' : layer.color,
      roughness: layer.id === 'bones' || skin ? 0.62 : 0.45,
      transparent: layer.id !== 'bones',
    })
    if (skin) Object.assign(m, skinSurface(pores))
    return m
  }, [meshes, layer, layer.id === 'skin' && pores]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => material.dispose(), [material])
  // The small branches have no colors painted on them, as the vessels do. With the material above they would be black.
  // The second one is for those just under the skin: without skin they are not on the next screen.
  const twigs = useMemo(
    () => [0, 1].map(() => new MeshStandardMaterial({ color: layer.color, emissive: layer.color, emissiveIntensity: 0.12, roughness: 0.5, transparent: true })),
    [layer],
  )
  useEffect(() => () => twigs.forEach((m) => m.dispose()), [twigs])
  const group = useRef(null)
  const invalidate = useThree((s) => s.invalidate)
  useEffect(() => {
    const all = groups.current
    all[id] = { layer: layer.id, group: group.current, material, twigs }
    // A layer has arrived when all its pieces are there.
    if (PIECES.every((p) => p.layer !== layer || all[p.key])) onLayer(layer.id)
    invalidate()
    return () => {
      delete all[id]
    }
  }, [groups, id, layer, material, twigs, invalidate, onLayer])

  return (
    <group ref={group} visible={false}>
      {meshes.map((m) => (
        <mesh
          key={m.userData.partId}
          geometry={m.geometry}
          material={material}
          renderOrder={ORDER.indexOf(layer.id)}
          castShadow={layer.id !== 'skin'}
          receiveShadow={layer.id !== 'skin'}
          raycast={noTap}
        />
      ))}
      {withTwigs && TWIG_LAYERS.includes(layer.id) && TWIG_REGIONS.includes(modelOf(region)) && (
        <PlainTwigs region={region} layer={layer} materials={twigs} renderOrder={ORDER.indexOf(layer.id)} visible={showTwigs} />
      )}
    </group>
  )
}

function Ready({ what, onDone }) {
  useReady(what, onDone)
  return null
}

// The model behind the home screen: it turns slowly while its layers fade into each other.
// It changes the materials itself on each frame, so React does not draw everything again.
// home: false while the student is leaving. The layers then fade to those of the next screen, layerStates,
// and onDone says that the normal model can take over.
// onReady: once, when every layer has loaded and is prepared.
// still: it does not move.
// first: the app has just opened, so it starts with bones, which load first.
// regions: those of the next (or last) screen. The others fade away completely.
// twigs: the next screen shows the small branches. The home screen always does.
// prepareFor: get all shapes ready now, because the student is choosing an organ or topic. Those of this kind come first.
// solo: an organ or topic is alone on the next (or last) screen, so all of the body fades away.
export default function Backdrop({ home, first, still, solo, prepareFor, regions, twigs, layerStates, onStage, onLayer, onReady, onDone }) {
  const invalidate = useThree((s) => s.invalidate)
  // The small branches come after everything else, so the loading screen does not take longer.
  const gl = useThree((s) => s.gl)
  const [ready, setReady] = useState(() => prepared.has(gl))
  const nextLevel = (region, id) => (!solo && regions.includes(region) ? (LEVEL[layerStates[id]] ?? 0) : 0)
  const handleReady = useCallback(() => {
    setReady(true)
    onReady()
  }, [onReady])
  const [filesReady, setFilesReady] = useState(() => new Set())
  const file = prepareFor && nextFile(prepareFor, filesReady)
  const handleFile = useCallback(() => setFilesReady((all) => new Set([...all, file])), [file])
  const groups = useRef({})
  const levels = useRef(null)
  const now = useRef(null)
  const done = useRef(false)
  const quality = useQuality()
  const watch = useRef(null)
  watch.current ??= createWatch()
  useEffect(() => {
    watch.current.reset()
    invalidate()
  }, [quality, invalidate])
  if (!levels.current) {
    levels.current = Object.fromEntries(PIECES.map(({ key, region, layer }) => [key, first ? Number(layer.id === 'bones') : nextLevel(region, layer.id)]))
    levels.current[UNDER_SKIN] = Number(first || layerStates.skin !== 'hidden')
    now.current = { stage: first && !still ? BONES : 1, time: first ? HOLD - 0.6 : 0 }
  }
  useEffect(() => {
    done.current = false
    if (home) onStage(now.current.stage)
    invalidate()
  }, [home, still, solo, layerStates, invalidate, onStage])

  useFrame((state, delta) => {
    const { controls } = state
    const dt = Math.min(delta, 0.05) // after a pause, such as another browser tab, go on from the same place
    const level = levels.current
    const { stage } = now.current
    let moving = false
    const under = Number(home || layerStates.skin !== 'hidden')
    const step = still ? 1 : dt / LEAVE
    level[UNDER_SKIN] = under > level[UNDER_SKIN] ? Math.min(under, level[UNDER_SKIN] + step) : Math.max(under, level[UNDER_SKIN] - step)
    if (level[UNDER_SKIN] !== under) moving = true
    const closed = SKIN.every((key) => level[key] === 1 && groups.current[key]) // the skin hides the rest

    for (const { key, region, layer: { id } } of PIECES) {
      const part = groups.current[key]
      if (!part) continue
      const inside = home && STAGES[stage].id === 'skin' && id !== 'skin'
      if (inside && !closed) {
        // Skin comes back over what is there. The other layers change when nobody can see them.
      } else {
        const goal = home ? (STAGES[stage].faded?.includes(id) ? LEVEL.faded : Number(STAGES[stage].layers.includes(id))) : nextLevel(region, id)
        const step = still || (inside && !underSkin(region, id)) ? 1 : dt / (home ? FADE : LEAVE)
        level[key] = goal > level[key] ? Math.min(goal, level[key] + step) : Math.max(goal, level[key] - step)
        if (level[key] !== goal) moving = true
      }
      // Bones are solid, except on the way to or from a region without the hand.
      if (id === 'bones' && part.material.transparent !== level[key] < 1) {
        part.material.transparent = level[key] < 1
        part.material.needsUpdate = true
      }
      part.material.opacity = level[key]
      part.twigs[0].opacity = level[key]
      part.twigs[1].opacity = level[key] * level[UNDER_SKIN]
      part.group.visible = level[key] > 0.005 && (id === 'skin' || !closed || underSkin(region, id))
      // See-through ribs are drawn after the vessels behind them, or they would still hide them.
      const order = id === 'bones' && level[`${region} arteries`] > 0 && !(level[`${region} muscles`] > 0) ? OVER_VESSELS : ORDER.indexOf(id)
      if (part.order !== order) {
        part.order = order
        part.group.children.forEach((m) => (m.renderOrder = order))
      }
      const shadow = id !== 'skin' && level[key] > 0.5
      if (part.shadow !== shadow) {
        part.shadow = shadow
        part.group.children.forEach((m) => (m.castShadow = shadow && m.name !== 'twigs'))
      }
    }

    // Again after a change of graphics. The light changes a moment later than the rest, so wait for it.
    const lit = Boolean(state.scene.environment) === quality.reflections
    if (lit && !prepared.get(state.gl)?.has(quality) && PIECES.every((p) => groups.current[p.key])) {
      // Too slow: Automatic takes a lower choice, and that is prepared next.
      prepare(state, groups.current, quality).then((ms) => tookLong(ms) || handleReady(), handleReady)
    }

    if (!home) {
      if (moving) invalidate()
      else if (!done.current) {
        done.current = true
        onDone()
      }
      return
    }
    if (still) return
    // A picture on time can still take 33 ms, when a phone saves its battery. So only longer ones count as slow.
    const ms = prepared.get(state.gl)?.get(quality)?.ready && watch.current.add(delta) * 0.75
    // A browser also slows down a window that is covered. So see whether drawing really takes that long.
    if (ms > SLOW) tookLong(Math.min(ms, 2 * drawNow(state)))
    controls?.rotate(SPEED * dt, 0, true)
    now.current.time += dt
    if (now.current.time > HOLD + FADE) {
      const next = (stage + 1) % STAGES.length
      if (PIECES.every((p) => !STAGES[next].layers.includes(p.layer.id) || groups.current[p.key])) {
        now.current = { stage: next, time: 0 }
        onStage(next)
      }
    }
    invalidate()
  })

  const pieces = PIECES.map(({ key, region, layer }) => {
    const Piece = LIGHT.includes(region) ? LightLayer : HandLayer
    return (
      <Suspense key={key} fallback={null}>
        <Piece id={key} region={region} layer={layer} groups={groups} pores={quality.pores} withTwigs={ready} showTwigs={home || twigs} onLayer={onLayer} />
      </Suspense>
    )
  })
  return (
    <>
      {pieces}
      {file && (
        <Suspense fallback={null}>
          <Ready key={`${file.region} ${file.layer}`} what={file} onDone={handleFile} />
        </Suspense>
      )}
    </>
  )
}
