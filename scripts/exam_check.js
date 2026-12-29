// Browser checks, development only. Run in the page:
//   const check = await import('/scripts/exam_check.js')
//   await check.exam(['Muscles'])   plays an exam with every part of these layers and measures
//                                   how much of each glowing part can be seen
//   await check.find(['Muscles'])   plays a Find it exam, and finds out from where each part can be
//                                   tapped and how many parts must be hidden first
//   await check.cases()             plays all cases, or those of the regions between the brackets, and measures how much of each glowing part is seen
//   await check.notes()             opens the notes of every part
import { CASES } from '/src/data/cases.js'
import { HARD_TO_TAP, isIn, LAYERS, modelOf, PARTS } from '/src/data/parts.js'
import { REGIONS } from '/src/data/regions.js'

const wait = (ms) => new Promise((r) => setTimeout(r, ms))
const button = (text) => [...document.querySelectorAll('button')].find((b) => b.textContent.includes(text))

// Points spread over a part. A small, simple shape has its corners inside the bones, so it needs points in between.
function pointsOf(mesh, wanted) {
  const { index, attributes } = mesh.geometry
  const at = (i) => mesh.position.clone().fromBufferAttribute(attributes.position, i)
  const count = attributes.position.count
  const points = []
  for (let i = 0; i < count; i += Math.max(1, Math.floor(count / wanted))) points.push(at(i))
  if (count < 200 && index) {
    for (let t = 0; t < index.count; t += 3) {
      const [a, b, c] = [0, 1, 2].map((k) => at(index.getX(t + k)))
      for (const [u, v] of [[0.33, 0.33], [0.5, 0.25], [0.25, 0.5], [0.25, 0.25], [0.48, 0.48], [0.48, 0.04], [0.04, 0.48]]) {
        points.push(a.clone().multiplyScalar(1 - u - v).addScaledVector(b, u).addScaledVector(c, v))
      }
    }
  }
  return points
}

// How many percent of the part's points can be seen, below the title bar.
function visible(id) {
  const { scene, camera, raycaster, controls } = window.__viewer()
  // A tab in the background draws slowly, so finish the camera movement here.
  for (let i = 0; i < 200; i++) controls.update(0.05)
  camera.updateMatrixWorld()
  scene.updateMatrixWorld()
  const meshes = []
  scene.traverse((o) => o.isMesh && PARTS.some((p) => p.id === o.name) && meshes.push(o))
  // A nerve that runs through two regions has a piece in each.
  const pieces = meshes.filter((m) => m.name === id)
  if (!pieces.length) return null
  const { height } = document.querySelector('canvas').getBoundingClientRect()
  let seen = 0
  let total = 0
  for (const part of pieces) for (const point of pointsOf(part, 60)) {
    total++
    const v = point.applyMatrix4(part.matrixWorld)
    const distance = v.distanceTo(camera.position)
    v.project(camera)
    if (Math.abs(v.x) > 1 || Math.abs(v.y) > 1 || ((1 - v.y) / 2) * height < 64) continue
    raycaster.setFromCamera(v, camera)
    const hit = raycaster.intersectObjects(meshes, false)[0]
    if (pieces.includes(hit?.object) && Math.abs(hit.distance - distance) < 0.0005) seen++
  }
  return Math.round((100 * seen) / total)
}

const least = (found) => Object.entries(found).sort((a, b) => a[1] - b[1]).slice(0, 8)

// The background of the home screen first fades to the normal model. A tab in the background does not draw by itself.
async function settle() {
  for (let i = 0; i < 60; i++) {
    window.__viewer().advance(performance.now())
    await wait(30)
  }
}

async function begin(layerNames, kind, places) {
  button(kind === 'Cases' ? 'Cases mode' : 'Exam mode').click()
  if (kind !== 'Cases') {
    await wait(100)
    ;[...document.querySelectorAll('.exam-kind')].find((l) => l.textContent.includes(kind)).click()
  }
  await settle()
  // The regions first: only some have organs to choose.
  const choose = [['.places .topic', REGIONS.filter((r) => places?.includes(r.id)).map((r) => (r.side ? `${r.side} ${r.name.toLowerCase()}` : r.name))], ['.topics:not(.places) .topic', layerNames]]
  for (const [labels, names] of choose) for (const label of document.querySelectorAll(labels)) {
    const input = label.querySelector('input')
    if (input.checked !== names.some((n) => label.textContent.includes(n))) input.click()
    await wait(20)
  }
  ;[button('Start with all'), button('Start with')].find((x) => x.style.visibility !== 'hidden').click()
  await wait(100)
}

// Waits until the app has handled a click and drawn the result a few times, so the new view is in place.
async function drawn() {
  await wait(60)
  for (let i = 0; i < 4; i++) await Promise.race([new Promise(requestAnimationFrame), wait(100)])
}

// Which part a tap would hit at each sampled point of this part, and where on the page that is.
function taps(id) {
  const { scene, camera, raycaster, controls } = window.__viewer()
  for (let i = 0; i < 200; i++) controls.update(0.05)
  camera.updateMatrixWorld()
  scene.updateMatrixWorld()
  const meshes = []
  scene.traverse((o) => o.isMesh && o.name && meshes.push(o))
  const part = meshes.find((m) => m.name === id)
  const box = document.querySelector('canvas').getBoundingClientRect()
  const own = []
  const covers = {}
  for (const point of pointsOf(part, 80)) {
    const v = point.applyMatrix4(part.matrixWorld).project(camera)
    const x = Math.round(box.left + ((v.x + 1) / 2) * box.width) // a tap lands on a whole pixel
    const y = Math.round(box.top + ((1 - v.y) / 2) * box.height)
    if (Math.abs(v.x) > 0.98 || Math.abs(v.y) > 0.98 || document.elementFromPoint(x, y)?.tagName !== 'CANVAS') continue
    v.set(((x - box.left) / box.width) * 2 - 1, 1 - ((y - box.top) / box.height) * 2, 0)
    raycaster.setFromCamera(v, camera)
    const hit = raycaster.intersectObjects(meshes, false)[0]?.object.name
    if (hit === id) own.push([x, y])
    else if (hit) covers[hit] = (covers[hit] ?? 0) + 1
  }
  return { own, covers }
}

// A click as the browser sends it, so the app's own tapping rules are used.
export function tap([clientX, clientY]) {
  const canvas = document.querySelector('canvas')
  const more = { clientX, clientY, bubbles: true, pointerId: 1, pointerType: 'touch', offsetX: 0, offsetY: 0 }
  for (const type of ['pointermove', 'pointerdown', 'pointerup']) canvas.dispatchEvent(new PointerEvent(type, more))
  canvas.dispatchEvent(new MouseEvent('click', more))
}

// Front and back of every view: two views for one region, four for the whole arm.
const LOOKS = [null, 'Turn over', 'See ', 'Turn over', 'See ', 'Turn over', 'See ', 'Turn over']

// places: the regions to ask about.
export async function find(layerNames, places = ['left-hand']) {
  const wanted = PARTS.filter((p) => isIn(p, places) && layerNames.includes(LAYERS.find((l) => l.id === p.layer).name) && !HARD_TO_TAP.has(p.id))
  await begin(layerNames, 'Find it', places)
  const layerOf = (id) => PARTS.find((p) => p.id === id).layer
  const hidden = {}
  const problems = []
  let asked = 0
  while (document.querySelector('.wanted') && asked < 200) {
    const { id, name, layer } = PARTS.find((p) => p.name === document.querySelector('.wanted').textContent)
    asked++
    for (let i = 0; i < 40 && !window.__viewer().scene.getObjectByName(id); i++) await wait(100)
    let done = false
    let peeled = 0
    while (!done && peeled < 12) {
      let best = {}
      for (const press of LOOKS) {
        if (press) button(press)?.click()
        await drawn()
        const { own, covers } = taps(id)
        if (own.length > 0) {
          tap(own[Math.floor(own.length / 2)])
          await wait(60)
          done = true
          break
        }
        for (const [other, n] of Object.entries(covers)) if (layerOf(other) === layer) best[other] = (best[other] ?? 0) + n
      }
      if (done) break
      const [cover] = Object.entries(best).sort((a, b) => b[1] - a[1])[0] ?? []
      let spot
      for (const press of cover ? LOOKS : []) {
        if (press) button(press)?.click()
        await drawn()
        spot = taps(cover).own[0]
        if (spot) break
      }
      if (!spot) break
      tap(spot)
      await wait(60)
      button('Hide it').click()
      await drawn()
      peeled++
    }
    if (peeled) hidden[name] = peeled
    if (!done) problems.push(`cannot be tapped: ${name}`)
    if (button('This one')?.disabled !== false) {
      problems.push(`tap did nothing: ${name}`)
      break
    }
    else button('This one').click()
    await wait(60)
    if (!document.querySelector('.panel').textContent.includes('Correct.')) {
      problems.push(`wrong: ${name}. ${document.querySelector('.panel .stack')?.textContent}`)
      if (problems.length > 9) break
    }
    button('Next').click()
    await wait(60)
  }
  const score = document.querySelector('.score')?.textContent
  if (!score) button('End exam').click()
  await wait(100)
  button('Home').click()
  await wait(300) // going home takes a moment
  return { asked, of: wanted.length, score, hidden, problems }
}

export async function exam(layerNames, places = ['left-hand']) {
  const wanted = PARTS.filter((p) => isIn(p, places) && layerNames.includes(LAYERS.find((l) => l.id === p.layer).name))
  await begin(layerNames, 'Name it', places)
  const found = {}
  const problems = []

  while (document.querySelector('#question')) {
    const glowing = []
    for (let i = 0; i < 20 && glowing.length === 0; i++) {
      await wait(300)
      window.__viewer().scene.traverse((o) => o.isMesh && o.material.toneMapped === false && PARTS.some((p) => p.id === o.name) && glowing.push(o))
    }
    // A nerve that runs through two regions has a piece in each.
    const parts = new Set(glowing.map((m) => m.name)).size
    if (parts !== 1) problems.push(`glowing: ${parts}`)
    const id = glowing[0].name
    found[id] = visible(id)
    const { name } = PARTS.find((p) => p.id === id)
    const choices = [...document.querySelectorAll('.choice')]
    if (new Set(choices.map((c) => c.textContent)).size !== 4) problems.push(`choices: ${name}`)
    choices.find((c) => c.lastChild.textContent === name).click()
    await wait(50)
    button('Next').click()
    await wait(50)
  }
  const result = { asked: Object.keys(found).length, of: wanted.length, score: document.querySelector('.score').textContent, least: least(found), problems }
  button('Home').click()
  await wait(300) // going home takes a moment
  return result
}

export async function cases(...places) {
  let late = 0
  await begin([], 'Cases', places.length > 0 ? places : REGIONS.map((r) => r.id))
  const found = {}
  const problems = []
  while (document.querySelector('.case')) {
    const story = document.querySelector('.case > p').textContent
    const c = CASES.find((x) => x.story === story)
    const choices = [...document.querySelectorAll('.choice')]
    if (choices.length !== 4) problems.push(`choices: ${c.id}`)
    if (document.querySelector('.case-result')) problems.push(`answer shown early: ${c.id}`)
    choices.find((x) => x.lastChild.textContent === c.answers[0]).click()
    await wait(250)
    for (let i = 0; i < 30 && !window.__viewer().scene.getObjectByName(c.part); i++) await wait(100)
    // The first case opens while the zoom from the home screen is still going on.
    if (Object.keys(found).length === 0) await wait(3000)
    found[c.id] = visible(c.part)
    // Measured before the camera was told where to go? Then it is right a moment later.
    if (!found[c.id]) {
      await wait(1000)
      found[c.id] = visible(c.part)
      late++
    }
    const panel = document.querySelector('.panel')
    if (!panel.textContent.includes('Correct.')) problems.push(`wrong: ${c.id}`)
    if (!panel.querySelector('.case-result .pages')?.textContent) problems.push(`no place in a book: ${c.id}`)
    if (panel.scrollWidth > panel.clientWidth) problems.push(`too wide: ${c.id}, ${[...panel.querySelectorAll('*')].filter((e) => e.getBoundingClientRect().right > panel.getBoundingClientRect().left + panel.clientWidth).map((e) => `${e.className} ${e.textContent.slice(0, 60)}`).join(' | ')}`)
    button('Next').click()
    await wait(60)
  }
  const result = { asked: Object.keys(found).length, of: CASES.filter((c) => places.length === 0 || places.map(modelOf).includes(c.region)).length, score: document.querySelector('.score').textContent, least: least(found), late, problems }
  button('Home').click()
  await wait(300) // going home takes a moment
  return result
}

// Steps through the open notes panel to one part, then measures it.
export async function goTo(id) {
  const { name } = PARTS.find((p) => p.id === id)
  for (let i = 0; i < 40 && document.querySelector('.study h2').textContent !== name; i++) {
    button('Next').click()
    await wait(30)
  }
  await wait(1500)
  return visible(id)
}

// Needs the notes panel to be open already.
export async function notes() {
  const read = {}
  const problems = []
  for (let i = 0; i < 40; i++) {
    const panel = document.querySelector('.study')
    const name = panel.querySelector('h2').textContent
    if (read[name]) break
    const headings = panel.querySelectorAll('h3').length
    const pages = [...panel.querySelectorAll('.pages')].filter((p) => p.textContent).length // places in the books
    if (headings < 3 || pages < 2) problems.push(`${name}: ${headings} headings, ${pages} places in books`)
    if (panel.querySelector('a[href*=wiki]')) problems.push(`${name}: links to Wikipedia`)
    if (panel.scrollWidth > panel.clientWidth) problems.push(`${name}: too wide`)
    read[name] = true
    button('Next').click()
    await wait(60)
  }
  return { read: Object.keys(read).length, problems }
}
