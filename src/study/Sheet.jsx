import { useRef } from 'react'
import './sheet.css'

// On a phone the notes are a sheet over the bottom of the screen, with three heights: small shows only the title,
// middle leaves most of the screen to the hand, and large is for reading. On a computer they are a column instead.
const AFTER = { middle: 'large', large: 'small', small: 'middle' }
const SAYS = { middle: 'Make the notes larger', large: 'Make the notes small', small: 'Open the notes' }

// The bar to drag or tap. It sits at the top of a .panel.
export function SheetHandle({ size, onSize }) {
  const drag = useRef(null)
  const down = (e) => {
    const panel = e.currentTarget.closest('.panel')
    drag.current = { panel, y: e.clientY, height: panel.offsetHeight, moved: false }
    e.currentTarget.setPointerCapture(e.pointerId)
  }
  const move = (e) => {
    const d = drag.current
    if (!d) return
    const up = d.y - e.clientY
    if (Math.abs(up) > 6) d.moved = true
    if (d.moved) d.panel.style.height = `${Math.max(60, Math.min(d.height + up, window.innerHeight * 0.88))}px`
  }
  const end = () => {
    const d = drag.current
    if (!d?.moved) return
    const part = d.panel.offsetHeight / window.innerHeight
    d.panel.style.height = ''
    onSize(part < 0.27 ? 'small' : part < 0.58 ? 'middle' : 'large')
  }
  // The click comes after the drag has ended, and must not change the size once more.
  const click = () => {
    const moved = drag.current?.moved
    drag.current = null
    if (!moved) onSize(AFTER[size])
  }
  return (
    <button
      type="button"
      className="sheet-handle"
      aria-label={SAYS[size]}
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={end}
      onPointerCancel={end}
      onClick={click}
    />
  )
}
