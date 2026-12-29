// Fetches the files with shapes, the most wanted first. The browser alone gives all files the same share of the
// connection, so the region a student opens would have to wait for all those they did not ask for.
export const BRANCHES = 10 // the rank of the small branches: after all shapes
export const LATER = 20 // nobody is waiting for it yet
const AT_ONCE = 6
const LATER_AT_ONCE = 2
const STALLED = 20000 // milliseconds without any data, after which a file is asked for again
const TRIES = 6

const sleep = (ms) => new Promise((done) => setTimeout(done, ms))
const online = () => new Promise((done) => (globalThis.navigator?.onLine === false ? addEventListener('online', done, { once: true }) : done()))

// One try. onPart: how much of the file is here, from 0 to 1.
async function download(url, { get, stalled, later, onPart }) {
  const stop = new AbortController()
  let timer
  const wait = () => {
    clearTimeout(timer)
    timer = setTimeout(() => stop.abort(new Error('No data came')), stalled)
  }
  try {
    wait()
    const answer = await get(url, { signal: stop.signal, priority: later ? 'low' : 'auto' })
    if (!answer.ok) throw Object.assign(new Error(`Status ${answer.status}`), { gone: answer.status >= 400 && answer.status < 500 && answer.status !== 429 })
    const size = Number(answer.headers.get('content-length'))
    const parts = []
    let length = 0
    const reader = answer.body.getReader()
    for (;;) {
      wait()
      const { done, value } = await reader.read()
      if (done) break
      parts.push(value)
      length += value.length
      if (size) onPart(Math.min(1, length / size))
    }
    const all = new Uint8Array(length)
    let at = 0
    for (const part of parts) {
      all.set(part, at)
      at += part.length
    }
    return all.buffer
  } finally {
    clearTimeout(timer)
  }
}

export function createFetcher({ get = (...a) => fetch(...a), stalled = STALLED, pause = (n) => sleep(500 * 2 ** n) } = {}) {
  const jobs = new Map() // the files that are on their way or wait for their turn
  const ranks = new Map() // how much each file is wanted. A low number goes first
  const listeners = new Set()
  let running = 0
  let batch = new Set() // the shapes somebody waits for, since the last time nobody did
  let percent = 0

  const rankOf = (url) => ranks.get(url) ?? 0
  function measure() {
    for (const job of jobs.values()) if (rankOf(job.url) < BRANCHES) batch.add(job)
    if (!batch.size) return
    const all = [...batch]
    if (all.every((job) => job.over)) batch = new Set()
    const next = Math.floor((99 * all.reduce((sum, job) => sum + (job.over ? 1 : job.part), 0)) / all.length)
    if (next === percent) return
    percent = next
    listeners.forEach((l) => l())
  }

  async function work(job) {
    for (let n = 0; ; n++) {
      try {
        return await download(job.url, { get, stalled, later: rankOf(job.url) >= LATER, onPart: (part) => ((job.part = part), measure()) })
      } catch (error) {
        if (error.gone || n === TRIES - 1) throw error
        await pause(n)
        await online()
      }
    }
  }
  function next() {
    for (;;) {
      const job = [...jobs.values()].filter((j) => !j.started).sort((a, b) => rankOf(a.url) - rankOf(b.url))[0] // equal ones stay in order
      if (!job || running >= (rankOf(job.url) >= LATER ? LATER_AT_ONCE : AT_ONCE)) return
      job.started = true
      running++
      work(job)
        .then(job.done, job.fail)
        .finally(() => {
          running--
          job.over = true
          jobs.delete(job.url)
          ranks.delete(job.url)
          measure()
          next()
        })
    }
  }

  return {
    // Says how much a file is wanted, before or while it is fetched. It never becomes less.
    want(url, rank) {
      if (rank >= (ranks.get(url) ?? Infinity)) return
      ranks.set(url, rank)
      if (!jobs.has(url)) return
      measure()
      next()
    },
    fetchFile(url) {
      let job = jobs.get(url)
      if (!job) {
        job = { url, part: 0, started: false, over: false }
        job.promise = new Promise((done, fail) => Object.assign(job, { done, fail }))
        jobs.set(url, job)
        measure()
        queueMicrotask(next) // so those asked for together are put in order first
      }
      return job.promise
    },
    // How much of what the student waits for is here, in percent.
    progress: () => percent,
    subscribe(listener) {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
  }
}

export const { want, fetchFile, progress, subscribe } = createFetcher()
