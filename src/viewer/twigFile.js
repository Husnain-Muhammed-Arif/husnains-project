// The file with the small branches. It starts with a line of text (JSON), followed by numbers:
// how many points each branch has (16 bit), where the points are (3 x 16 bit), how thick it is there (8 bit).
const THICK = 0.000006 // metres per step of the thickness

export function pack(groups) {
  const low = [Infinity, Infinity, Infinity]
  const high = [-Infinity, -Infinity, -Infinity]
  const lines = groups.flatMap((g) => g.lines)
  for (const { points } of lines) {
    for (const p of points) p.forEach((v, i) => ([low[i], high[i]] = [Math.min(low[i], v), Math.max(high[i], v)]))
  }
  const step = Math.max(...high.map((v, i) => v - low[i])) / 65535
  const head = { low, step, groups: groups.map((g) => ({ partId: g.partId, level: g.level, ...(g.skin && { skin: true }), lines: g.lines.length })) }
  let text = JSON.stringify(head)
  text += ' '.repeat(text.length % 2 ? 0 : 1) + '\n'
  const counts = Uint16Array.from(lines, (l) => l.points.length)
  const places = Uint16Array.from(lines.flatMap((l) => l.points.flatMap((p) => p.map((v, i) => Math.round((v - low[i]) / step)))))
  const thick = Uint8Array.from(lines.flatMap((l) => l.radii.map((r) => Math.min(255, Math.max(1, Math.round(r / THICK))))))
  const parts = [new TextEncoder().encode(text), new Uint8Array(counts.buffer), new Uint8Array(places.buffer), thick]
  const file = new Uint8Array(parts.reduce((n, p) => n + p.length, 0))
  let at = 0
  for (const p of parts) {
    file.set(p, at)
    at += p.length
  }
  return file
}

// Returns a list of { partId, level, skin, counts, points, radii }, with all branches of a group after each other.
// skin: these lie just under the skin, far above the muscles. See scripts/twigs_skin.mjs.
export function unpack(buffer) {
  const bytes = new Uint8Array(buffer)
  const end = bytes.indexOf(10) + 1
  const { low, step, groups } = JSON.parse(new TextDecoder().decode(bytes.subarray(0, end)))
  const total = groups.reduce((n, g) => n + g.lines, 0)
  const counts = new Uint16Array(buffer, end, total)
  const size = counts.reduce((n, c) => n + c, 0)
  const places = new Uint16Array(buffer, end + total * 2, size * 3)
  const thick = new Uint8Array(buffer, end + total * 2 + size * 6, size)
  let line = 0
  let at = 0
  return groups.map(({ partId, level, skin = false, lines }) => {
    const own = counts.subarray(line, (line += lines))
    const n = own.reduce((sum, c) => sum + c, 0)
    const points = Float32Array.from(places.subarray(at * 3, (at + n) * 3), (v, i) => low[i % 3] + v * step)
    const radii = Float32Array.from(thick.subarray(at, at + n), (r) => r * THICK)
    at += n
    return { partId, level, skin, counts: own, points, radii }
  })
}

// Makes a tube with this many sides around every line. share: only this part of the lines, the thickest.
// Returns the lists that three.js needs.
export function tubes({ counts: all, points, radii }, sides, share = 1) {
  const counts = all.subarray(0, Math.ceil(all.length * share))
  const n = counts.reduce((sum, c) => sum + c, 0)
  const position = new Float32Array(n * sides * 3)
  const normal = new Float32Array(n * sides * 3)
  const index = new Uint32Array((n - counts.length) * sides * 6)
  const cos = Array.from({ length: sides }, (_, s) => Math.cos((s / sides) * Math.PI * 2))
  const sin = Array.from({ length: sides }, (_, s) => Math.sin((s / sides) * Math.PI * 2))
  let first = 0
  let put = 0
  for (const count of counts) {
    // u stands square on the line, and turns along with it, so the tube is not twisted.
    let ux = 0.31
    let uy = 0.87
    let uz = 0.38
    for (let k = 0; k < count; k++) {
      const i = first + k
      const a = (k ? i - 1 : i) * 3
      const b = (k < count - 1 ? i + 1 : i) * 3
      let dx = points[b] - points[a]
      let dy = points[b + 1] - points[a + 1]
      let dz = points[b + 2] - points[a + 2]
      const d = Math.hypot(dx, dy, dz) || 1
      dx /= d
      dy /= d
      dz /= d
      let along = ux * dx + uy * dy + uz * dz
      if (Math.abs(along) > 0.98) {
        ;[ux, uy, uz] = [uy, uz, ux]
        along = ux * dx + uy * dy + uz * dz
      }
      ux -= along * dx
      uy -= along * dy
      uz -= along * dz
      const u = Math.hypot(ux, uy, uz) || 1
      ux /= u
      uy /= u
      uz /= u
      const vx = dy * uz - dz * uy
      const vy = dz * ux - dx * uz
      const vz = dx * uy - dy * ux
      for (let s = 0; s < sides; s++) {
        const at = (i * sides + s) * 3
        const nx = ux * cos[s] + vx * sin[s]
        const ny = uy * cos[s] + vy * sin[s]
        const nz = uz * cos[s] + vz * sin[s]
        normal[at] = nx
        normal[at + 1] = ny
        normal[at + 2] = nz
        position[at] = points[i * 3] + nx * radii[i]
        position[at + 1] = points[i * 3 + 1] + ny * radii[i]
        position[at + 2] = points[i * 3 + 2] + nz * radii[i]
        if (k === count - 1) continue
        const p = i * sides + s
        const q = i * sides + ((s + 1) % sides)
        index[put++] = p
        index[put++] = q
        index[put++] = p + sides
        index[put++] = q
        index[put++] = q + sides
        index[put++] = p + sides
      }
    }
    first += count
  }
  return { position, normal, index }
}
