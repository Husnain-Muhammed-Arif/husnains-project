// Looks at every injury in the browser. Run the app, then in the browser console:
//   const c = await import('/scripts/injury_check.js')
//   await c.sheet(0, 8)     a picture of several injuries side by side, with their labels. Click it to close.
//   await c.overlaps()      every label that covers another one or the key, for all injuries, views and sides
const wait = (ms) => new Promise((r) => setTimeout(r, ms))
const button = (text) => [...document.querySelectorAll('button')].find((b) => b.textContent.trim() === text)
const inList = () => [...document.querySelectorAll('.panel .choice')]
const visible = (selector) => [...document.querySelectorAll(selector)].filter((e) => e.style.visibility === 'visible')

export async function open(n) {
  if (button('Injury mode')) button('Injury mode').click()
  else button('All injuries')?.click()
  await wait(120)
  inList()[n].click()
  // Another region may still have to appear.
  await wait(500)
}

// Jumps to the end of the camera move and draws. A browser tab in the background does not draw by itself,
// and hears too late that the key made the 3D view smaller. The first view of a layer also has to load.
async function settle() {
  const { gl, scene, camera, advance, controls, setSize } = window.__viewer()
  await wait(60)
  const { width, height } = document.querySelector('.stage').getBoundingClientRect()
  const { size } = window.__viewer()
  if (size.width !== width || size.height !== height) setSize(width, height)
  for (let i = 0; i < 40; i++) {
    controls.update(10)
    advance(performance.now())
    await wait(20)
    advance(performance.now())
    if (visible('.hand-label').length > 0) break
    await wait(50)
  }
  gl.render(scene, camera)
  return gl.domElement
}

function drawLabels(pen, place, scale) {
  pen.strokeStyle = '#fff6df'
  for (const line of visible('.hand-labels line')) {
    const at = (name) => Number(line.getAttribute(name))
    pen.beginPath()
    pen.moveTo(...place(at('x1'), at('y1')))
    pen.lineTo(...place(at('x2'), at('y2')))
    pen.stroke()
  }
  pen.font = 'bold 9px sans-serif'
  for (const label of visible('.hand-label')) {
    const box = label.getBoundingClientRect()
    const [x, y] = place(box.left, box.top)
    pen.fillStyle = '#0b2824'
    pen.fillRect(x, y, Math.max(box.width * scale, pen.measureText(label.textContent).width + 4), box.height * scale)
    pen.fillStyle = '#ffd9a0'
    pen.fillText(label.textContent, x + 2, y + 11)
  }
}

export async function sheet(from, to, { view, turn = false } = {}) {
  document.querySelector('body > canvas')?.remove()
  const paper = document.createElement('canvas')
  Object.assign(paper, { width: innerWidth, height: innerHeight })
  paper.style = 'position:fixed;inset:0;z-index:99;background:#123a34'
  paper.onclick = () => paper.remove()
  const pen = paper.getContext('2d')
  const across = Math.ceil((to - from) / 2)
  const w = innerWidth / across
  const h = innerHeight / 2
  for (let n = from; n < to; n++) {
    await open(n)
    if (view) button(view).click()
    if (turn) button('Turn over').click()
    const drawn = await settle()
    const x = ((n - from) % across) * w
    const y = Math.floor((n - from) / across) * h
    const scale = h / drawn.clientHeight
    const pixels = drawn.height / drawn.clientHeight
    const cut = Math.min(drawn.clientWidth, w / scale)
    const skipped = (drawn.clientWidth - cut) / 2
    pen.save()
    pen.beginPath()
    pen.rect(x, y, w - 2, h - 2)
    pen.clip()
    pen.drawImage(drawn, skipped * pixels, 0, cut * pixels, drawn.height, x, y, cut * scale, h)
    drawLabels(pen, (px, py) => [x + (px - skipped) * scale, y + py * scale], scale)
    pen.fillStyle = '#fff'
    pen.font = '13px sans-serif'
    pen.fillText(document.querySelector('.injury h2').textContent.slice(0, 36), x + 4, y + h - 8)
    pen.restore()
  }
  document.body.append(paper)
}

const touch = (p, q) => p.left < q.right && q.left < p.right && p.top < q.bottom && q.top < p.bottom

export async function overlaps(from = 0, to = Infinity) {
  const found = []
  let checked = 0
  await open(0)
  button('All injuries').click()
  await wait(120)
  const count = inList().length
  for (let n = from; n < Math.min(count, to); n++) {
    await open(n)
    const name = document.querySelector('.injury h2').textContent
    const views = document.querySelectorAll('.injury-views button')
    for (const view of views.length > 0 ? views : [null]) {
      view?.click()
      for (const side of ['front', 'turned']) {
        await settle()
        checked++
        const labels = visible('.hand-label')
        const boxes = [...labels, document.querySelector('.sign-key'), ...document.querySelectorAll('.view-tools button')].map((e) => [e.textContent, e.getBoundingClientRect()])
        const stage = document.querySelector('.stage').getBoundingClientRect()
        boxes.forEach(([a, p], i) => {
          if (i < labels.length && (p.left < 0 || p.right > stage.right + 1 || p.bottom > stage.bottom + 1)) found.push([name, side, a, 'outside'])
          for (const [b, q] of boxes.slice(i + 1)) if (touch(p, q)) found.push([name, side, a, b.slice(0, 24)])
        })
        if (labels.length === 0) found.push([name, side, view?.textContent, 'no label'])
        button('Turn over').click()
      }
    }
  }
  return { count, checked, found }
}
