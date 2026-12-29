import { LAYERS } from '../data/parts.js'

const colorOf = Object.fromEntries(LAYERS.map((l) => [l.id, l.color]))
// One part that was found, for the list of results.
export const partItem = ({ part, alias }) => ({ on: 'part', ref: part.id, name: part.name, color: colorOf[part.layer], detail: alias ? `${part.group}. Matches “${alias}”` : part.group })
