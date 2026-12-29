import { PARTS } from './parts.js'
import { NERVE_SUPPLY } from './relations.js'

// The kinds of topics in Isolate mode. Each fills in the fields that all its topics share. The fields are explained in organs.js.

// A muscle group with its nerves. The button makes the muscles see-through, because they hide the nerves.
export const group = ({ muscles, nerves, ...row }) => ({
  kind: 'muscles',
  parts: [...muscles, ...nerves],
  bare: nerves,
  inside: { through: muscles, hide: [], words: ['See the nerves', 'See the muscles'] },
  injuries: [],
  cases: [],
  ...row,
})

// A nerve with every muscle that it and its branches supply. The muscles start see-through.
export const nerve = ({ nerves, ...row }) => {
  const muscles = PARTS.filter((p) => NERVE_SUPPLY[p.id]?.some((n) => nerves.includes([n].flat()[0]))).map((p) => p.id)
  return {
    kind: 'nerves',
    parts: [...nerves, ...muscles],
    about: nerves,
    inside: { through: muscles, hide: [], words: ['See the nerve', 'See the muscles'], start: true },
    side: 'palm',
    injuries: [],
    cases: [],
    ...row,
  }
}

// A joint: the bones and ligaments are the topic itself.
export const joint = ({ through, words, ...row }) => ({ kind: 'joints', inside: { through, hide: [], ...(words && { words }) }, side: 'palm', cases: [], ...row })

// A space with its walls and what runs through it. The button makes the walls see-through.
export const space = ({ walls, contents, ...row }) => ({
  kind: 'spaces',
  parts: [...walls, ...contents],
  about: [],
  bare: contents,
  inside: { through: walls, hide: [], words: ['See the contents', 'See the walls'] },
  side: 'palm',
  ...row,
})

export const vessels = (row) => ({ kind: 'vessels', side: 'palm', injuries: [], cases: [], ...row })
