import { Suspense, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { CameraControls, CameraControlsImpl, Environment, Lightformer, Outlines } from '@react-three/drei'
import { Box3, MathUtils, Mesh, Object3D, Raycaster, Vector2, Vector3 } from 'three'
import { LYMPH_NODES } from '../data/organs.js'
import { armsOf, isMirrored, LAYERS, modelOf, partById, wholeOf } from '../data/parts.js'
import { TWIG_LAYERS, TWIG_REGIONS } from '../data/twigs.js'
import { useQuality } from '../settings/useSettings.js'
import Alone from './Alone.jsx'
import Backdrop, { reducedMotion } from './Backdrop.jsx'
import { progress, subscribe } from './fetching.js'
import { acrossScene, boxOf, FOV, frameView, HOME_MIDDLE } from './framing.js'
import Halo from './Halo.jsx'
import { findShape, glowing, headAt, piecesToDraw } from './heads.js'
import { HEALTHY, lookOf, SOFT } from './injuryLook.js'
import { HandLabels, InjuryOverlay } from './InjuryOverlay.jsx'
import Joined, { BOTH, DRAWN, ONLY_TAPPED } from './Joined.jsx'
import { markLook, Rim, ShinesThrough } from './Marked.jsx'
import { allHere, HAND, keepRegions, Regions, useCentre, useLayer } from './models.js'
import { skinSurface } from './skinSurface.js'
import { trimmed } from './trimmed.js'
import Twigs, { SHINE } from './Twigs.jsx'

const SELECTED = '#ff8a1f'
const GLOW = '#ff5a00' // deeper, because light on top of light turns yellow
const RELATED = '#2f9fd6'
const EDGE = '#fff6df'
const DIMMED = 0.38
const SOFT_MUSCLE = 0.38
const SOFT_MUSCLE_THIN = 0.26 // where muscles behind each other all show
// Nerves, vessels and lymph nodes: too small to lie behind something.
const isThin = (id) => TWIG_LAYERS.includes(partById.get(id)?.layer) || LYMPH_NODES.includes(id)
const cannotTap = () => null
const { ACTION } = CameraControlsImpl
// The middle of the view stays within this, in metres, so the arm cannot be pushed out of sight.
const REACHABLE = new Box3(new Vector3(-0.1, -0.13, -0.1), new Vector3(0.1, 0.36, 0.1))
const NONE = []
const RAYCASTER = { firstHitOnly: true, 'layers-mask': BOTH }
// Without a mouse nothing can be pointed at, only tapped. Then the search for the part under the finger is left out.
const CAN_HOVER = window.matchMedia('(any-hover: hover)').matches

// Some nerves and veins are thinner than a fingertip. A tap that just misses picks the nearest part
// of this layer, looking in small circles around the tap (in pixels). wanted: which shapes count.
function nearestPart({ camera, gl, scene }, { clientX, clientY }, wanted, circles = [4, 8, 12, 16]) {
  const meshes = []
  scene.updateMatrixWorld() // parts that were just brought back are not in place before the next drawing
  scene.traverse((o) => o.isMesh && partById.has(o.name) && wanted(o) && meshes.push(o))
  if (!meshes.length) return null
  const box = gl.domElement.getBoundingClientRect()
  const ray = new Raycaster()
  ray.firstHitOnly = true
  ray.layers.mask = BOTH
  for (const radius of circles) {
    for (let i = 0; i < 12; i++) {
      const x = clientX + radius * Math.cos((i * Math.PI) / 6) - box.left
      const y = clientY + radius * Math.sin((i * Math.PI) / 6) - box.top
      ray.setFromCamera(new Vector2((x / box.width) * 2 - 1, 1 - (y / box.height) * 2), camera)
      const hit = ray.intersectObjects(meshes, false)[0]
      if (hit) return hit.object.name
    }
  }
  return null
}

const ofLayer = (layerId) => (mesh) => partById.get(mesh.name).layer === layerId
const NEAR = [3, 5, 7, 9, 11] // close together, because some lymph nodes are only a few pixels wide

// Healthy parts are see-through in Injury mode. A tap goes through them to a part that is hit,
// unless a bone is in between. Healthy muscles can be tapped too. Other healthy parts are so pale that
// a tap goes through them to the bone, except with a nerve injury.
function tapped({ intersections, object }, injury) {
  if (!injury || injury.signs.has(object.name)) return object.name
  const layerOf = (hit) => partById.get(hit.object.name)?.layer
  const solid = intersections.find((h) => injury.signs.has(h.object.name) || ['bones', 'skin'].includes(layerOf(h)))
  if (!solid) return object.name
  const through = injury.signs.has(solid.object.name) || (injury.type !== 'nerve' && layerOf({ object }) !== 'muscles')
  return through ? solid.object.name : object.name
}

function Part({ mesh, bones, layer, state, joined, selected, picked, pickedThin, related, lit, through, glassy, hovered, locked, tapLayer, injury, onSelect, onArm, onHover }) {
  const get = useThree((s) => s.get)
  const { pores } = useQuality()
  // In a Find it exam only the asked layer counts. The bones are there to find your way.
  const other = Boolean(tapLayer) && tapLayer !== layer.id
  // While a part is selected, the rest steps back, but can still be tapped. Not when other parts are lit
  // too: then those must be seen. In a Find it exam the bones stay, to find your way.
  const dim = picked && !selected && !lit && !other
  const id = mesh.userData.partId
  // In Injury mode the skin keeps its colors, because these show what is numb.
  const keepsColor = Boolean(injury) && layer.id === 'skin'
  const marked = (selected || related) && !keepsColor
  const look = useMemo(() => injury && lookOf(injury, layer.id, id, mesh, bones, pores), [injury, layer.id, id, mesh, bones, pores])
  const changed = Boolean(look) && !marked
  const healthy = Boolean(injury) && !look && !marked && layer.id !== 'bones'
  // Healthy muscles keep their own colors, red with pale tendons, but soft. The rest turns pale.
  const softMuscle = healthy && layer.id === 'muscles'
  // The organs too, or the heart would be a ghost. solid: healthy parts that are drawn as always.
  const solid = healthy && Boolean(injury.solid?.includes(id))
  const softOrgan = healthy && layer.id === 'organs' && !solid
  // clear: like one clean glass shape. Only the outermost wall is drawn, or the walls behind each other make spots.
  const around = Boolean(glassy?.around.has(id)) && !marked
  const last = around && LUNGS.has(id) ? 0.4 : 0 // after the airways inside them
  const clear = around || (healthy && Boolean(injury.clear?.includes(id)))
  // A broken bone or torn ligament is drawn after the healthy muscles, so these do not cover it.
  const deep = ['bone', 'ligament'].includes(injury?.type)
  const lifted = deep && changed && ['bones', 'ligaments'].includes(layer.id)
  const faded = (state === 'faded' || SEE_THROUGH.has(id) || Boolean(glassy?.has(id))) && !marked
  const painted = Boolean(mesh.geometry.attributes.color) && !marked && (!healthy || softMuscle || softOrgan || solid)
  // Skin covers everything else, so with Show related you look through it.
  const glass = Boolean(lit) && marked && layer.id === 'skin'
  const color = selected ? SELECTED : RELATED
  // Thin parts are often covered. They shine through, or a muscle in front would dull the glow.
  const shine = selected && !injury && TWIG_LAYERS.includes(layer.id)
  // The organs lie behind ribs and lungs.
  const inside = selected && layer.id === 'organs'
  // A light around it. No edge line then: that would come out between the folds of a muscle.
  const rimmed = selected && !shine && !glass && !keepsColor
  const bright = related && hovered ? 1.25 : 1
  const mark = useMemo(() => marked && markLook(color, layer.id, pores, bright), [marked, color, layer.id, pores, bright])
  return (
    <mesh
      name={id}
      userData-glowing={shine || inside}
      layers-mask={joined ? ONLY_TAPPED : DRAWN}
      geometry={mesh.geometry}
      position-x={mesh.position.x}
      scale-x={mesh.scale.x} // -1 for the right arm, see mirror.js
      castShadow={!faded && !dim && !healthy && layer.id !== 'skin'}
      // What lies under the skin would throw its shadow through it, onto the other leg for example.
      receiveShadow={!faded && layer.id !== 'skin'}
      renderOrder={lifted ? 3 : clear ? 1.5 + last : faded || glass || dim || (healthy && !solid) ? (layer.id === 'skin' ? 2 : 1) : 0}
      // See-through layers let taps reach what is underneath.
      raycast={faded || glass ? cannotTap : Mesh.prototype.raycast}
      onClick={(e) => {
        e.stopPropagation()
        // A drag to turn the hand also ends in a click: ignore those.
        if (locked || e.delta > 6) return
        onArm(mesh.userData.region)
        // Exams and Injury mode are about whole muscles.
        const glow = tapLayer || injury ? undefined : glowing(e)
        if (glow) return onSelect(glow.object.name, headAt({ geometry: glow.object.geometry, userData: { partId: glow.object.name } }, glow.face))
        const head = tapLayer || injury ? undefined : headAt(mesh, e.face)
        onSelect(other ? nearestPart(get(), e.nativeEvent, ofLayer(tapLayer)) : tapped(e, injury), head)
      }}
      {...(CAN_HOVER && {
        onPointerOver: (e) => {
          e.stopPropagation()
          if (e.pointerType === 'mouse' && !other) onHover(id)
        },
        onPointerOut: () => onHover((h) => (h === id ? null : h)),
      })}
    >
      <meshStandardMaterial
        toneMapped={!marked} // keeps the orange and blue bright
        key={`${marked}-${bright}-${selected}-${painted}-${faded}-${glass}-${dim}-${healthy}-${solid}-${clear}-${lifted}-${changed && injury.id}-${layer.id === 'skin' && pores}`}
        vertexColors={painted || (marked && Boolean(mesh.geometry.attributes.color))}
        color={marked || painted ? '#ffffff' : healthy ? HEALTHY : layer.color}
        roughness={layer.id === 'bones' || layer.id === 'skin' ? 0.62 : 0.45}
        emissive="#ffffff"
        emissiveIntensity={selected && keepsColor ? 0.05 : hovered && !marked ? 0.12 : 0}
        transparent={faded || glass || dim || (healthy && !solid) || lifted || (changed && Boolean(look.seeThrough))}
        opacity={softMuscle && !faded && !dim ? (deep ? SOFT_MUSCLE_THIN : SOFT_MUSCLE) : faded || (healthy && !solid) ? (last ? 0.2 : clear ? 0.42 : 0.22) : glass ? 0.25 : dim ? DIMMED : 1}
        depthWrite={!glass && (!healthy || solid || clear || (softMuscle && !deep))}
        // The pleura and the lung lie within a millimetre of each other. Without this, splinters of both would show.
        {...(SEE_THROUGH.has(id) && !marked && { polygonOffset: true, polygonOffsetUnits: -900, polygonOffsetFactor: -1, opacity: 0.13 })}
        {...(mark || (changed || softMuscle
          ? { onBeforeCompile: (look ?? SOFT).patch, customProgramCacheKey: () => (look ?? SOFT).key }
          : layer.id === 'skin' && skinSurface(pores)))}
      />
      {changed && ['nerves', 'arteries'].includes(layer.id) && (
        // The hurt nerve or artery is drawn over the rest, so you can follow it past the injury.
        <mesh geometry={mesh.geometry} renderOrder={4} raycast={cannotTap}>
          <meshBasicMaterial
            key={injury.id}
            color={layer.color}
            transparent
            opacity={0.95}
            toneMapped={false}
            depthTest={false}
            depthWrite={false}
            onBeforeCompile={look.patch}
            customProgramCacheKey={() => look.key}
          />
        </mesh>
      )}
      {clear && (
        <mesh geometry={mesh.geometry} renderOrder={1.2 + last} raycast={cannotTap}>
          <meshBasicMaterial transparent colorWrite={false} />
        </mesh>
      )}
      {selected && !rimmed && <Outlines color={EDGE} thickness={2} angle={0} toneMapped={false} />}
      {shine && <Halo geometry={mesh.geometry} color={GLOW} id={id} />}
      {rimmed && <Rim geometry={mesh.geometry} color={GLOW} small={isThin(id)} />}
      {(shine || inside || (marked && through && lit)) && (
        <ShinesThrough geometry={mesh.geometry} color={color} layer={layer.id} pores={pores} selected={selected} thin={isThin(id)} mixed={related && !glass && !pickedThin && !lit.onTop?.includes(id)} opacity={glass ? 0.3 : !selected ? (pickedThin ? 0.6 : 0.68) : lit ? 1 : inside ? 0.5 : SHINE} />
      )}
    </mesh>
  )
}

// The thin coverings of the lungs, the heart and the spinal cord. A tap goes through them.
const SEE_THROUGH = new Set(['pleura', 'pericardium', 'greater-omentum', 'lesser-omentum', 'spinal-dura'])
const LUNGS = new Set(['right-lung', 'left-lung'])

// These lie up to 3.4 mm outside the skin, mostly because the model they come from has a slightly thicker hand. Behind solid
// skin nobody sees a vein anyway, so they are not drawn then. If the student hides a piece of skin, they are back.
const POKE_OUT = ['palmar-venous-network', 'intercapitular-veins', 'superficial-radial-nerve', 'proper-palmar-digital-arteries', 'posterior-brachial-cutaneous']
const underSkin = (hidden) => ([...hidden].some((id) => partById.get(id)?.layer === 'skin') ? hidden : new Set([...hidden, ...POKE_OUT]))

function Layer({ layer, state, hiddenParts, selectedId, lit, hoverId, trim, solo, ...rest }) {
  const whole = useLayer(layer.id)
  const open = useContext(Regions)
  const right = Boolean(open.oneArm) && open.some(isMirrored)
  const meshes = useMemo(() => (trim ? whole.map((m) => trimmed(m, trim, right)) : whole), [whole, trim, right])
  const bones = useLayer('bones')
  const chosen = wholeOf(selectedId)
  const wanted = (id) => id === chosen || lit?.has(id) || (state !== 'only' && !hiddenParts.has(id))
  // Vessels and nerves without a mark or a color of their own are drawn together.
  // An organ alone has only a few, and making one shape of a whole layer takes time.
  // With more than one region open there are so many bones, ligaments and muscles that these are joined too.
  const many = useContext(Regions).length > 1 && ['bones', 'ligaments', 'muscles'].includes(layer.id)
  const own = useMemo(() => new Set(meshes), [meshes]) // not the pieces of a muscle that is taken apart
  const joins = (m, selected) => !solo && (many || TWIG_LAYERS.includes(layer.id)) && own.has(m) && !rest.injury && !selected && !lit?.has(m.userData.partId) && !SEE_THROUGH.has(m.userData.partId) && m.userData.partId !== hoverId && !rest.glassy?.has(m.userData.partId)
  const pieces = meshes
    .filter((m) => wanted(m.userData.partId))
    .flatMap((m) => piecesToDraw(m, selectedId, hiddenParts, state === 'only' || hiddenParts.has(m.userData.partId)))
  const together = pieces.filter((p) => joins(p.mesh, p.selected)).map((p) => p.mesh)
  const faded = state === 'faded'
  const dim = Boolean(selectedId) && !lit && !(rest.tapLayer && rest.tapLayer !== layer.id)
  return [
    together.length > 0 && <Joined key="joined" all={meshes} meshes={together} color={layer.color} roughness={layer.id === 'bones' ? 0.62 : 0.45} faded={faded} dim={dim} opacity={faded ? 0.22 : dim ? DIMMED : 1} />,
    ...pieces.map(({ mesh: m, selected, head }) => (
      <Part
        key={`${m.userData.region} ${head ?? m.userData.partId}${m.userData.alone ? ` alone ${m.userData.alone}` : ''}`}
        joined={joins(m, selected)}
        mesh={m}
        bones={bones}
        layer={layer}
        state={state}
        selected={selected}
        picked={Boolean(selectedId)}
        pickedThin={isThin(selectedId)}
        related={Boolean(lit?.has(m.userData.partId))}
        lit={lit}
        hovered={m.userData.partId === hoverId}
        {...rest}
      />
    )),
  ]
}

// at: the middle of what is in view, because the light for the shadows reaches only 40 cm around it.
function Lights({ at }) {
  // The lights turn with the camera, like a headlamp, so every side is lit well.
  const lamp = useRef(null)
  const { reflections, shadow } = useQuality()
  const [aim] = useState(() => new Object3D())
  useFrame(({ camera }) => lamp.current.quaternion.copy(camera.quaternion))

  return (
    <>
      {reflections ? (
        <Environment resolution={128} environmentIntensity={0.5}>
          <Lightformer form="rect" intensity={2} position={[0, 5, 0]} scale={[8, 8]} />
          <Lightformer form="rect" intensity={1} color="#fff1dc" position={[0, 0, 5]} scale={[8, 6]} />
          <Lightformer form="rect" intensity={1} color="#fff1dc" position={[0, 0, -5]} scale={[8, 6]} />
        </Environment>
      ) : (
        <hemisphereLight args={['#fffaf0', '#d9c7b0', 1.1]} />
      )}
      <group ref={lamp} position={at}>
        <primitive object={aim} />
        <directionalLight
          target={aim}
          position={[-0.35, 0.45, 0.6]}
          intensity={2.3}
          color="#fff4e2"
          key={shadow}
          castShadow={shadow > 0}
          shadow-mapSize={[shadow || 512, shadow || 512]}
          shadow-camera-left={-0.4}
          shadow-camera-right={0.4}
          shadow-camera-top={0.4}
          shadow-camera-bottom={-0.4}
          shadow-camera-near={0.1}
          shadow-camera-far={1.6}
          shadow-bias={-0.0004}
          shadow-normalBias={0.0006}
        />
        <directionalLight target={aim} position={[0.5, 0.1, -0.5]} intensity={1} color="#cfeee2" />
      </group>
    </>
  )
}

// Moves the camera whenever the view changes. onTouch: the student has turned or moved the model.
// onMiddle: gets the middle of what is in view. sideShown: a ref that gets the side the camera chose.
// waiting: the model is not there yet, so the camera stays where it is.
function Aim({ view, waiting, sideShown, onFocus, onTouch, onMiddle }) {
  const controls = useThree((s) => s.controls)
  const size = useThree((s) => s.size)
  const invalidate = useThree((s) => s.invalidate)
  const moved = useRef(false)
  const own = useRef(null) // the view in which the student has turned or moved the model
  const latest = useRef(view)
  const was = useRef(size)
  useEffect(() => {
    latest.current = view
  }, [view])
  useEffect(() => {
    if (!controls) return
    const touched = () => {
      own.current = latest.current
      onTouch()
    }
    controls.addEventListener('control', touched)
    return () => controls.removeEventListener('control', touched)
  }, [controls, onTouch])
  const bones = useLayer('bones')
  const centre = useCentre()
  const regions = useContext(Regions)
  const atHome = waiting || view.area === 'home'
  useEffect(() => {
    if (atHome) {
      controls?.setBoundary() // the model turns by itself, and the student cannot move it
      return onMiddle(HOME_MIDDLE)
    }
    const onlyHand = regions.every((r) => HAND.includes(modelOf(r)))
    const hands = regions.map((r) => {
      const box = REACHABLE.clone()
      if (isMirrored(r)) [box.min.x, box.max.x] = [box.max.x, box.min.x].map((x) => acrossScene(x, centre))
      return box
    })
    const box = onlyHand ? hands.reduce((all, hand) => all.union(hand)) : boxOf(bones, centre).expandByScalar(0.15)
    controls?.setBoundary(box)
    onMiddle(onlyHand && regions.length === 1 ? [isMirrored(regions[0]) ? acrossScene(0, centre) : 0, 0, 0] : box.getCenter(new Vector3()).toArray())
  }, [controls, atHome, regions, bones, centre, onMiddle])
  // A panel that comes or goes makes the picture smaller or wider. The model must not jump then: it stays on the same
  // spot of the screen, and flies on from there.
  useLayoutEffect(() => {
    const { width, height } = was.current
    was.current = size
    if (!controls || !moved.current || own.current === latest.current || (width === size.width && height === size.height)) return
    const point = (2 * controls.distance * Math.tan(MathUtils.degToRad(FOV / 2))) / height // how large one pixel is there
    const { x, y } = controls.getFocalOffset(undefined, false)
    controls.dollyTo((controls.distance * size.height) / height, false)
    controls.setFocalOffset(x + (point * (size.width - width)) / 2, y + (point * (size.height - height)) / 2, 0, false)
  }, [controls, size])
  // After a moment in which the computer was busy, the camera goes on from where it was, instead of skipping a piece.
  useEffect(() => {
    if (!controls) return
    const { update } = controls
    controls.update = (delta) => update.call(controls, Math.min(delta, 0.04))
    return () => {
      controls.update = update
    }
  }, [controls])
  // The layers that hold the part and, with Show related, the connected parts. The rest is not loaded for this.
  const ids = [view.focus, ...(view.around ?? []), ...(view.fit ?? [])]
  const needed = new Set([view.load, ...ids.map((id) => partById.get(id)?.layer)])
  const [a, b, c, d, e, f, g, h] = LAYERS.map((l) => useLayer(needed.has(l.id) ? l.id : 'bones'))

  useEffect(() => {
    if (!controls || waiting) return
    // Only the size of the screen or of the notes changed: leave the model the way the student has put it.
    if (own.current === view) return
    // With both arms open, the camera goes to the one the student is busy with.
    const arms = armsOf(regions)
    const right = arms.length === 2 ? Boolean(view.right) : arms[0] === 'right'
    const otherArm = (m) => arms.length === 2 && armsOf([m.userData.region]).length > 0 && isMirrored(m.userData.region) !== right
    const shapes = [a, b, c, d, e, f, g, h].flat().filter((m) => !otherArm(m))
    const find = (id) => {
      const shape = findShape(shapes, id)
      return shape && trimmed(shape, view.trim, Boolean(regions.oneArm) && regions.some(isMirrored))
    }
    const mesh = view.focus && find(view.focus)
    const around = view.around?.map(find)
    const alone = view.fit?.map(find).filter(Boolean)
    const { position, target, distance, side = 'palm', offset = [0, 0, 0] } = frameView(view, { mesh, around, bones, centre, alone }, size, right)
    const glide = moved.current && !reducedMotion()
    // To and from the home screen the camera takes its time.
    controls.smoothTime = view.slow ? 0.5 : 0.2
    if (view.area === 'home' && glide) {
      // The model keeps turning, so its angle is left alone.
      controls.moveTo(...target, true)
      controls.dollyTo(distance, true)
      controls.rotatePolarTo(Math.PI / 2, true)
    } else if (!view.keep) {
      controls.setLookAt(...position, ...target, glide)
      sideShown.current = side
      // The shortest way round, however often it has turned.
      controls.normalizeRotations()
    }
    controls.setFocalOffset(...offset, glide)
    moved.current = true
    invalidate()
    // This only runs once the layers have loaded.
    onFocus(view.focus ?? view.load)
  }, [controls, view, waiting, a, b, c, d, e, f, g, h, bones, centre, regions, size, invalidate, onFocus, sideShown])
  return null
}

function Waiting() {
  const percent = useSyncExternalStore(subscribe, progress)
  return (
    <span>
      Loading the model…{percent > 0 && <b aria-hidden="true"> {percent}%</b>}
    </span>
  )
}

// In the place of a layer whose files are still on their way.
function Arriving({ onCount }) {
  useEffect(() => {
    onCount((n) => n + 1)
    return () => onCount((n) => n - 1)
  }, [onCount])
  return null
}

// waiting: its files are still on their way, so the body of the home screen stays in view and keeps turning.
// covered: the skin hides everything. The small branches just under it would flicker through.
function Scene({ home, covered, waiting, settled, onSettled, still, solo, prepareFor, onStage, layerStates, onArriving, onLayer, onReady, locked, injuryView, board, twigs, bare, ...rest }) {
  const centre = useCentre()
  const [first, setFirst] = useState(true)
  const [wasSolo, setWasSolo] = useState(false) // the student came from an organ or topic, so nothing of the body was in view
  if (!home && !waiting && wasSolo !== solo) setWasSolo(solo)
  const handleDone = useCallback(() => {
    onSettled(true)
    setFirst(false)
  }, [onSettled])
  const backdrop = home || !settled
  // The hand in the backdrop is the real one, and the rest a light copy. So while it fades, the real other regions are
  // there already, where the camera flies to.
  const regions = useContext(Regions)
  const direct = useMemo(() => (home || solo ? NONE : backdrop ? regions.filter((r) => !HAND.includes(r)) : regions), [home, solo, backdrop, regions])
  // A moment later, when what was in view before has faded away.
  const open = home ? '' : regions.join()
  useEffect(() => {
    const timer = setTimeout(() => keepRegions(open ? open.split(',') : []), 4000)
    return () => clearTimeout(timer)
  }, [open])
  const [hovered, setHoverId] = useState(null)
  const hoverId = locked ? null : hovered
  useEffect(() => {
    document.body.style.cursor = hoverId ? 'pointer' : ''
    return () => {
      document.body.style.cursor = ''
    }
  }, [hoverId])

  const layersOf = (open) => open.length > 0 && LAYERS.filter((l) => layerStates[l.id] !== 'hidden').map((l) => (
    <Suspense key={l.id} fallback={<Arriving onCount={onArriving} />}>
      <Layer layer={l} state={layerStates[l.id]} hoverId={hoverId} onHover={setHoverId} locked={locked} solo={solo} {...rest} />
    </Suspense>
  ))
  const twigsOf = (wanted) => wanted && LAYERS.filter((l) => TWIG_LAYERS.includes(l.id) && ['shown', 'faded'].includes(layerStates[l.id])).flatMap((l) => regions.filter((r) => TWIG_REGIONS.includes(modelOf(r))).map((r) => (
    <Twigs key={`${r} ${l.id}`} region={r} layer={l} state={layerStates[l.id]} underSkin={Boolean(solo) || layerStates.skin !== 'hidden'} selectedColor={SELECTED} locked={locked} {...rest} hiddenParts={bare ?? rest.hiddenParts} />
  )))

  return (
    <group position={centre}>
      {backdrop && (
        <Backdrop
          home={home || waiting}
          first={first}
          solo={home || waiting ? wasSolo : solo}
          prepareFor={prepareFor}
          regions={regions}
          still={still}
          twigs={Boolean(twigs)}
          layerStates={layerStates}
          onStage={onStage}
          onLayer={onLayer}
          onReady={onReady}
          onDone={handleDone}
        />
      )}
      <group visible={!waiting}>
        <Alone show={solo && !home} home={home} regions={regions}>
          {layersOf(regions)}
          {twigsOf(solo && twigs)}
        </Alone>
        <Regions.Provider value={direct}>{layersOf(direct)}</Regions.Provider>
        <group visible={!covered}>{twigsOf(twigs && !solo && !backdrop)}</group>
        {rest.injury && (
          <Suspense fallback={null}>
            <InjuryOverlay injury={rest.injury} view={injuryView} board={board} onSelect={rest.onSelect} />
          </Suspense>
        )}
      </group>
    </group>
  )
}

// Lets the browser test find parts on screen. Not included in the online version.
function TestHook() {
  const get = useThree((s) => s.get)
  useEffect(() => {
    window.__viewer = get
  }, [get])
  return null
}

// home: the model is the background of the home screen. still: it does not move. onStage: which layers it shows now.
// onLayer: this layer has loaded. onReady: all of them have, and the graphics card is ready.
// solo: an organ or topic is alone in view. prepareFor: the kind the student is choosing from now.
// locked: parts can be turned but not tapped, so an exam can't be cheated.
// through: the selected part shines through whatever covers it.
// lit: with Show related, the IDs of the connected parts. lit.onTop: the selected part lies over these.
// tapLayer: only parts of this layer can be tapped.
// injury: one from data/injuries.js with what effectsOf() found, to show what no longer works.
// injuryView: 'works' or 'skin'.
// twigs: show the small branches. bare: the parts that show none, when these are more than the hidden ones.
// glassy: parts that are see-through now: with the button See inside, or because they are only around the organ (the set glassy.around).
// regions: the regions in view. onArm: gets the region of a part that is tapped.
// moving: one finger or the left mouse button moves the model instead of turning it.
export default function Viewer({
  home,
  still,
  solo,
  prepareFor,
  onStage,
  regions,
  view,
  layerStates,
  hiddenParts,
  selectedId,
  onSelect,
  onArm,
  onLayer,
  onReady,
  onFocus,
  sideShown,
  locked,
  through,
  lit,
  tapLayer,
  injury,
  injuryView,
  twigs,
  bare,
  glassy,
  moving,
  onTouch,
}) {
  const { dpr } = useQuality()
  const covered = !selectedId && !lit && !injury && !tapLayer && layerStates.skin === 'shown'
  const notDrawn = useMemo(() => (covered ? underSkin(hiddenParts) : hiddenParts), [covered, hiddenParts])
  const state = useRef(null)
  const board = useRef(null)
  const [middle, setMiddle] = useState([0, 0, 0])
  const [arriving, setArriving] = useState(0) // how many layers are still on their way
  const [settled, setSettled] = useState(false) // the backdrop is gone: its layers have faded to those of this screen
  if (home && settled) setSettled(false)
  const waiting = !home && !settled && (arriving > 0 || !allHere(regions, LAYERS.filter((l) => layerStates[l.id] !== 'hidden').map((l) => l.id)))
  const clear = useCallback(
    (e) => {
      if (locked || waiting) return
      if (tapLayer) return onSelect(nearestPart(state.current, e, ofLayer(tapLayer)))
      if (injury) return onSelect(null)
      // The glow is wider than a thin part. A tap on its edge must not take the glow away.
      if (nearestPart(state.current, e, (mesh) => mesh.userData.glowing, NEAR)) return
      const id = nearestPart(state.current, e, () => true, NEAR)
      if (!id || id !== wholeOf(selectedId)) onSelect(id)
    },
    [locked, waiting, onSelect, tapLayer, injury, selectedId],
  )
  return (
    <>
    <Canvas
      frameloop="demand"
      shadows="percentage"
      dpr={[1, dpr]}
      raycaster={RAYCASTER}
      camera={{ position: [0, 0, 0.6], fov: FOV, near: 0.01, far: 6 }}
      onPointerMissed={clear}
      onCreated={(s) => {
        state.current = s
      }}
      aria-label="3D model of the body"
      role="img"
    >
      <Regions.Provider value={regions}>
      <Lights at={middle} />
      <CameraControls
        makeDefault
        enabled={!home && !waiting}
        dollyToCursor
        minDistance={0.06}
        maxDistance={3.2}
        smoothTime={0.2}
        touches-one={moving ? ACTION.TOUCH_TRUCK : ACTION.TOUCH_ROTATE}
        mouseButtons-left={moving ? ACTION.TRUCK : ACTION.ROTATE}
      />
      <Suspense fallback={null}>
        <Scene
          home={home}
          covered={covered}
          waiting={waiting}
          settled={settled}
          onSettled={setSettled}
          still={still}
          solo={solo}
          prepareFor={prepareFor}
          onStage={onStage}
          layerStates={layerStates}
          onArriving={setArriving}
          hiddenParts={notDrawn}
          selectedId={selectedId}
          onSelect={onSelect}
          onArm={onArm}
          onLayer={onLayer}
          onReady={onReady}
          locked={locked || waiting}
          through={through}
          lit={lit}
          tapLayer={tapLayer}
          injury={injury}
          injuryView={injuryView}
          twigs={twigs}
          bare={bare}
          glassy={glassy}
          trim={injury?.trim ?? view.trim}
          board={board}
        />
      </Suspense>
      <Suspense fallback={null}>
        <Aim view={view} waiting={waiting} sideShown={sideShown} onFocus={onFocus} onTouch={onTouch} onMiddle={setMiddle} />
      </Suspense>
      </Regions.Provider>
      {import.meta.env.DEV && <TestHook />}
    </Canvas>
    <p className="arriving" role="status">{(waiting || (!home && arriving > 0)) && <Waiting />}</p>
    {injury && !waiting && <HandLabels key={`${injury.id}-${injuryView}`} ref={board} injury={injury} view={injuryView} />}
    </>
  )
}
