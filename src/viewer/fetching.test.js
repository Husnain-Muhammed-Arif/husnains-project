import assert from 'node:assert/strict'
import test from 'node:test'
import { BRANCHES, createFetcher, LATER } from './fetching.js'

const tick = () => new Promise((r) => setTimeout(r, 2))
// A server that answers when the test says so.
function server() {
  const asked = []
  const get = (url, { signal }) =>
    new Promise((ok, fail) => {
      signal.addEventListener('abort', () => fail(signal.reason))
      asked.push({ url, ok: () => ok(new Response('shape', { headers: { 'content-length': '5' } })), status: (status) => ok(new Response('', { status })), fail: () => fail(new TypeError('no network')) })
    })
  return { asked, get, names: () => asked.map((a) => a.url) }
}
// Unanswered files would keep the test waiting.
async function finish(s) {
  for (let i = 0; i < 6; i++) {
    s.asked.forEach((a) => a.ok())
    await tick()
  }
}
const quick = { pause: () => tick() }

test('files for later come two at a time, and what a student opens goes first', async () => {
  const s = server()
  const f = createFetcher({ get: s.get, ...quick })
  for (const url of ['a', 'b', 'c', 'd']) {
    f.want(url, LATER)
    f.fetchFile(url)
  }
  await tick()
  assert.deepEqual(s.names(), ['a', 'b'])
  f.want('twigs', BRANCHES)
  f.fetchFile('twigs')
  f.want('d', 0)
  await tick()
  assert.deepEqual(s.names(), ['a', 'b', 'd', 'twigs'])
  s.asked.forEach((a) => a.ok())
  await tick()
  assert.deepEqual(s.names(), ['a', 'b', 'd', 'twigs', 'c'])
  await finish(s)
})

test('those asked for together go by rank, six at a time, and each file is fetched once', async () => {
  const s = server()
  const f = createFetcher({ get: s.get, ...quick })
  for (let i = 9; i > 0; i--) {
    f.want(`f${i}`, i)
    assert.equal(f.fetchFile(`f${i}`), f.fetchFile(`f${i}`))
  }
  await tick()
  assert.deepEqual(s.names(), ['f1', 'f2', 'f3', 'f4', 'f5', 'f6'])
  s.asked[0].ok()
  await tick()
  assert.equal(s.names()[6], 'f7')
  await finish(s)
})

test('a file that stalls or fails is asked for again. One that does not exist is not', async () => {
  const s = server()
  const asked = async (n) => { while (s.asked.length < n) await tick() }
  const f = createFetcher({ get: s.get, stalled: 200, ...quick })
  const file = f.fetchFile('a')
  await asked(1)
  s.asked[0].fail()
  await asked(3) // the second gets no answer
  s.asked[2].ok()
  assert.equal(new TextDecoder().decode(await file), 'shape')
  const gone = f.fetchFile('b')
  await asked(4)
  s.asked[3].status(404)
  await assert.rejects(gone, /404/)
  assert.equal(s.asked.length, 4)
})

test('after six tries it gives up, and it can be asked for again', async () => {
  let tries = 0
  const f = createFetcher({ get: async () => { tries++; throw new TypeError('no network') }, ...quick })
  await assert.rejects(f.fetchFile('a'))
  assert.equal(tries, 6)
  await assert.rejects(f.fetchFile('a'))
  assert.equal(tries, 12)
})

test('the percentage counts only the shapes a student waits for', async () => {
  const s = server()
  const f = createFetcher({ get: s.get, ...quick })
  f.want('later', LATER)
  f.fetchFile('later')
  f.want('a', 0)
  f.want('b', 1)
  f.fetchFile('a')
  f.fetchFile('b')
  await tick()
  assert.equal(f.progress(), 0)
  s.asked.find((a) => a.url === 'a').ok()
  await tick()
  assert.equal(f.progress(), 49)
  await finish(s)
})
