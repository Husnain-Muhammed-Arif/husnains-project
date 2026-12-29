// Browser check, development only: how much work one picture and one finger movement are. Run in the page:
//   const speed = await import('/scripts/speed_check.js')
//   speed.measure()
// Times are of this computer. Compare them with each other, a phone is much slower.
const middle = (times) => Number(times.sort((a, b) => a - b)[Math.floor(times.length / 2)].toFixed(1))

export function measure(count = 24) {
  const { gl, scene, camera, controls } = window.__viewer()
  const context = gl.getContext()
  const pixel = new Uint8Array(4)
  const draw = () => {
    const start = performance.now()
    gl.render(scene, camera)
    context.readPixels(0, 0, 1, 1, context.RGBA, context.UNSIGNED_BYTE, pixel) // waits until the picture is done
    return performance.now() - start
  }
  draw()
  const pictures = Array.from({ length: count }, draw)
  const { triangles, calls } = gl.info.render

  // A finger that turns the hand.
  const canvas = gl.domElement
  const target = controls._domElement ?? canvas
  const box = canvas.getBoundingClientRect()
  const moves = Array.from({ length: count }, (_, i) => {
    const event = new PointerEvent('pointermove', {
      bubbles: true, pointerId: 1, pointerType: 'touch',
      clientX: box.left + box.width * (0.4 + 0.01 * (i % 20)), clientY: box.top + box.height * 0.45,
    })
    const start = performance.now()
    ;(target.contains(canvas) ? canvas : target).dispatchEvent(event)
    return performance.now() - start
  })
  return {
    picture: middle(pictures), move: middle(moves), triangles, calls,
    pixels: `${context.drawingBufferWidth} x ${context.drawingBufferHeight}`,
    shadows: gl.shadowMap.enabled, light: Boolean(scene.environment),
  }
}
