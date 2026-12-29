import { useContext, useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Box3, MathUtils, Mesh, Vector3 } from 'three'
import { isMirrored, LAYERS, modelOf, partById } from '../data/parts.js'
import { labelsOf, placeLabels } from '../injury/labels.js'
import { FOV } from './framing.js'
import { clock, numbSpots, strandsAt, visibleSpots } from './injuryLook.js'
import { acrossX } from './mirror.js'
import { Regions, useCentre, useLayer } from './models.js'

const EDGE = '#fff6df'
const SORE = '#ff3d6e' // for a painful spot where nothing is torn
const EDGE_ROOM = 14 // a spot closer to the edge of the view than this counts as outside it
const cannotTap = () => null
// The ring is drawn over everything, so a tap on it comes before everything too.
function tapFirst(raycaster, hits) {
  const before = hits.length
  Mesh.prototype.raycast.call(this, raycaster, hits)
  for (const hit of hits.slice(before)) hit.distance = 0
}

// The labels themselves, on top of the 3D view. InjuryOverlay moves them. The panel says the same
// in words, so screen readers skip these.
export function HandLabels({ ref, injury, view }) {
  return (
    <div className="hand-labels" ref={ref} aria-hidden="true">
      <svg>
        <defs>
          <marker id="arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto">
            <path d="M0 0 10 5 0 10z" fill={EDGE} />
          </marker>
        </defs>
        {labelsOf(injury, view).map((l) => (
          <line key={l.id} />
        ))}
      </svg>
      {labelsOf(injury, view).map((l) => (
        <p key={l.id} className={`hand-label hand-label-${l.id === 'cut' ? 'cut' : 'other'}`}>
          {l.text}
        </p>
      ))}
    </div>
  )
}

// Rings, moving lights and the places of the labels. board: the element of HandLabels.
export function InjuryOverlay({ injury, view, board, onSelect }) {
  const labels = useMemo(() => labelsOf(injury, view), [injury, view])
  const wanted = new Set(['nerves', 'bones'])
  if (view === 'skin') wanted.add('skin')
  // A mystery has no labels, but the ring needs its part too.
  const pointedAt = [...labels, { cuts: injury.cuts }].flatMap((l) => l.parts ?? l.cuts?.map((c) => c.on) ?? [])
  pointedAt.forEach((id) => wanted.add(partById.get(id).layer))
  // Everything is worked out on the left arm. For the right one the result is turned over at the end.
  const regions = useContext(Regions)
  const right = regions.some(isMirrored)
  const layers = LAYERS.map((l) => useLayer(wanted.has(l.id) ? l.id : 'bones', regions.map(modelOf)))
  const centre = useCentre()
  const marks = useRef(null)
  const wake = useRef(null)

  const { rings, spots, corners, sideCorners } = useMemo(() => {
    const all = layers.flat()
    // A nerve or vessel that passes the elbow has two pieces: one in each region.
    const find = (id) => all.filter((m) => m.userData.partId === id)
    const strandsOf = (id, ...at) => find(id).flatMap((m) => strandsAt(m, ...at))
    const bones = all.filter((m) => partById.get(m.userData.partId).layer === 'bones')
    const on = ({ on: id, at, y, above, apart, ...place }) => {
      if (at) return [new Vector3(...at).divideScalar(1000)]
      const { layer } = partById.get(id)
      const strands = above ? [] : strandsOf(id, y, place, bones)
      // A bone or a band is one thing, also where its outline is wide.
      if (['bones', 'ligaments'].includes(layer) && strands.length > 1 && !apart) {
        return [strands.reduce((sum, s) => sum.add(s), new Vector3()).divideScalar(strands.length)]
      }
      if (!above) return strands
      const box = new Box3()
      find(id).forEach((m) => box.expandByObject(m))
      return strandsOf(id, box.max.y - 0.002)
    }
    // The ring of a broken bone is on the break itself.
    const ring = (cut) => {
      if (cut.at) return on(cut)
      if (injury.ringAt) return [new Vector3(...injury.ringAt).divideScalar(1000)]
      const line = injury.hit?.[cut.on]?.lines?.[0]
      return line ? [new Vector3(...line.at).divideScalar(1000)] : on(cut)
    }
    const hit = all.filter((m) => ['lost', 'partly'].includes(injury.signs.get(m.userData.partId)?.sign))
    const solid = [...new Set([...bones, ...hit])]
    const box = new Box3()
    // The labels stand beside the hand, and the skin is wider than the bones.
    const skin = all.filter((m) => m.geometry.attributes.nerve)
    const outline = skin.length > 0 ? skin : solid
    outline.forEach((m) => box.expandByObject(m))
    return {
      rings: injury.cuts.filter((c) => !c.above).flatMap((c) => ring(c).map((spot) => ({ spot, id: c.on }))),
      spots: labels.map((l) => {
        if (l.numb) return numbSpots(all.filter((m) => m.geometry.attributes.nerve), l.numb)
        if (l.parts) return visibleSpots(l.parts.flatMap(find), solid)
        const strands = l.cuts.flatMap(l.id === 'cut' ? ring : on)
        const spot = strands[Math.floor(strands.length / 2)]
        return { palm: spot, back: spot }
      }),
      corners: [box.min, box.max].flatMap((a) => [box.min, box.max].map((b) => new Vector3(a.x, b.y, (box.min.z + box.max.z) / 2))),
      // Seen from the side of the body, the outline is as wide as the body is deep.
      sideCorners: [box.min, box.max].map((a) => new Vector3((box.min.x + box.max.x) / 2, (box.min.y + box.max.y) / 2, a.z)),
    }
    // The layers only change together with the injury or the view.
  }, [injury, labels, ...layers]) // eslint-disable-line react-hooks/exhaustive-deps

  const lively = ['cut', 'signal', 'flow', 'lowflow', 'noflow']
  const moving = view === 'works' && [...injury.signs.values()].some((s) => lively.includes(s.sign))
  useEffect(() => () => clearTimeout(wake.current), [])

  useFrame(({ camera, size, invalidate }, delta) => {
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (moving && !calm) {
      clock.value += Math.min(delta, 0.1)
      // About 30 pictures a second is smooth enough, and saves the battery.
      clearTimeout(wake.current)
      wake.current = setTimeout(invalidate, 33)
    }

    const point = new Vector3()
    for (const mark of marks.current.children) {
      const distance = mark.getWorldPosition(point).distanceTo(camera.position)
      mark.quaternion.copy(camera.quaternion)
      mark.scale.setScalar((distance * 2 * Math.tan(MathUtils.degToRad(FOV / 2))) / size.height)
    }

    if (!board.current) return
    const onScreen = (spot) => {
      point.copy(spot)
      if (right) point.x = acrossX(point.x)
      point.add(centre).project(camera)
      return { x: ((point.x + 1) / 2) * size.width, y: ((1 - point.y) / 2) * size.height }
    }
    const side = camera.position.z >= 0 ? 'palm' : 'back'
    const key = board.current.parentElement.querySelector('.sign-key')
    // Below the buttons at the top right.
    const tools = board.current.parentElement.querySelector('.view-switch')
    const box = { width: size.width, top: tools ? tools.parentElement.offsetTop + tools.offsetHeight + 8 : 72, bottom: size.height - 8 }
    // On a phone the key stands below the hand, otherwise in the corner of the view.
    if (key && key.offsetTop < size.height) box.leftBottom = key.offsetTop - 8
    const lines = board.current.querySelectorAll('line')
    const texts = board.current.querySelectorAll('.hand-label')
    // The labels of a new injury or view can arrive a moment later than this.
    if (texts.length !== labels.length || lines.length !== labels.length) {
      invalidate()
      return
    }
    const items = []
    labels.forEach((label, i) => {
      const spot = spots[i][side] ?? spots[i][side === 'palm' ? 'back' : 'palm']
      const at = spot && onScreen(spot)
      const x = at && MathUtils.clamp(at.x, EDGE_ROOM, size.width - EDGE_ROOM)
      const y = at && MathUtils.clamp(at.y, box.top, size.height - EDGE_ROOM)
      const outside = Boolean(at) && (x !== at.x || (y !== at.y && !(at.y > EDGE_ROOM && at.y < box.top)))
      // Zoomed in, only the injury itself is still pointed at, with an arrow.
      const show = Boolean(at) && (!outside || label.id === 'cut')
      texts[i].style.visibility = lines[i].style.visibility = show ? 'visible' : 'hidden'
      if (!show) return
      const text = spots[i][side] ? label.text : `${label.text} (other side)`
      if (texts[i].textContent !== text) texts[i].textContent = text
      items.push({ i, x, y: outside ? y : at.y, w: texts[i].offsetWidth, h: texts[i].offsetHeight, outside })
    })
    const across = (Math.abs(camera.getWorldDirection(point).x) > 0.7 ? sideCorners : corners).map((c) => onScreen(c).x)
    const places = placeLabels(items, { left: Math.min(...across), right: Math.max(...across) }, box)
    items.forEach(({ i, x, y, w, h, outside }, n) => {
      const { side: where, left, top } = places[n]
      texts[i].style.transform = `translate(${Math.round(left)}px, ${Math.round(top)}px)`
      const line = lines[i]
      line.setAttribute('x1', where === 'left' ? left + w : left)
      line.setAttribute('y1', top + h / 2)
      line.setAttribute('x2', x)
      line.setAttribute('y2', y)
      if (outside) line.setAttribute('marker-end', 'url(#arrow)')
      else line.removeAttribute('marker-end')
    })
  })

  return (
    <group ref={marks}>
      {rings.map(({ spot, id }, i) => (
        <group key={i} position={right ? [acrossX(spot.x), spot.y, spot.z] : spot}>
          <mesh
            raycast={tapFirst}
            onClick={(e) => {
              e.stopPropagation()
              if (e.delta <= 6) onSelect(id)
            }}
          >
            <circleGeometry args={[14, 24]} />
            <meshBasicMaterial transparent opacity={0} depthTest={false} depthWrite={false} />
          </mesh>
          {[['#0b2824', 7, 14], [injury.sore ? SORE : EDGE, 8.5, 12.5]].map(([color, inner, outer], n) => (
            <mesh key={color} renderOrder={6 + n} raycast={cannotTap}>
              <ringGeometry args={[inner, outer, 40]} />
              <meshBasicMaterial color={color} transparent depthTest={false} depthWrite={false} toneMapped={false} />
            </mesh>
          ))}
        </group>
      ))}
    </group>
  )
}
