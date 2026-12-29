import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { Regions } from './models.js'

const COME = 0.35 // seconds in which an organ or topic appears
const GO = 0.5 // the same, when the student leaves it

const restore = (all) => all.forEach((before, m) => Object.assign(m, before, { needsUpdate: true }))

// Makes everything in it appear or disappear slowly. React does not have to draw anything again for that.
function Fade({ out, onGone, children }) {
  const group = useRef(null)
  const invalidate = useThree((s) => s.invalidate)
  const level = useRef(0)
  const own = useRef(new Map()) // how each material was
  useLayoutEffect(() => {
    invalidate()
    if (!out) return
    // What is on its way out cannot be tapped.
    const meshes = []
    group.current.traverse((o) => o.isMesh && meshes.push([o, o.raycast]))
    meshes.forEach(([o]) => (o.raycast = () => null))
    return () => meshes.forEach(([o, raycast]) => (o.raycast = raycast))
  }, [out, invalidate])
  useFrame((_, delta) => {
    if (!out && level.current === 1) return
    const step = Math.min(delta, 0.05) / (out ? GO : COME)
    level.current = out ? Math.max(0, level.current - step) : Math.min(1, level.current + step)
    const now = level.current
    if (out && now === 0) return onGone()
    group.current.traverse((o) => {
      // The edge and the halo of a selected part cannot be see-through.
      if (o.material?.isShaderMaterial) o.visible = now === 1
      for (const m of [o.material ?? []].flat()) {
        if (!m.isMeshStandardMaterial || own.current.has(m)) continue
        own.current.set(m, { opacity: m.opacity, transparent: m.transparent })
        m.transparent = true
        m.needsUpdate = true
      }
    })
    own.current.forEach((before, m) => (m.opacity = before.opacity * now))
    if (now === 1) {
      restore(own.current)
      own.current.clear()
    }
    invalidate()
  })
  // Some materials are shared, so the next time they must be as they were.
  useEffect(() => {
    const all = own.current
    return () => restore(all)
  }, [])
  return <group ref={group}>{children}</group>
}

// An organ or topic that is alone in view. It is there at once, while the rest of the body fades. When the student goes
// back to the menu (home), the last picture of it stays until the body is back.
export default function Alone({ show, home, regions, children }) {
  const [last, setLast] = useState(null)
  if (show && (last?.children !== children || last.regions !== regions)) setLast({ regions, children })
  if (!show && !home && last) setLast(null)
  const now = show ? { regions, children } : last
  if (!now || !(show || home)) return null
  return (
    <Fade out={!show} onGone={() => setLast(null)}>
      <Regions.Provider value={now.regions}>{now.children}</Regions.Provider>
    </Fade>
  )
}
