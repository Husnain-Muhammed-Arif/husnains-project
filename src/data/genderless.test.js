import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import { test } from 'node:test'
import { HEADS, PARTS } from './parts.js'

// The model has no reproductive organs, male or female, and no urethra, until the user asks for them.
const LATER =
  /\b(pen(is|ile)|testi[cs]\w*|scrot\w*|prostat\w*|seminal|spermatic|ductus deferens|vas deferens|epididym\w*|uter(us|ine)|ovar(y|ies|ian)|vagin\w*|vulva\w*|clitor\w*|labi(a|al|um)\b(?! of)|bulbospongiosus|ischiocavernosus|cremaster\w*|gonadal|urethra\w*|round ligaments? of|perineal branch)\b/i

test('no reproductive part in the app', () => {
  const found = [...PARTS, ...HEADS].filter((p) => LATER.test(p.name)).map((p) => p.id)
  assert.deepEqual(found, [])
})

test('no shape of a reproductive part is taken from a model', () => {
  const found = []
  for (const file of readdirSync('src/data').filter((f) => f.endsWith('Parts.json'))) {
    for (const part of JSON.parse(readFileSync(`src/data/${file}`)))
      for (const piece of [part, part.alone ?? {}].flatMap((p) => [...(p.z ?? []), ...(p.o3d ?? [])]))
        if (LATER.test(piece)) found.push(`${part.id}: ${piece}`)
  }
  assert.deepEqual(found, [])
})
