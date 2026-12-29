// How many regions stay in the memory of the device. The whole body at once is too much for a phone, so there only what
// is open stays, with the regions that were open last. Safari does not say how much memory a phone has.
export const roomFor = ({ touch, memory }) => (touch && !(memory >= 8) ? 2 : Infinity)

// used: the regions in memory, the last opened first. open: those in view now, which always stay.
// Returns the new list and the regions to forget.
export function makeRoom(used, open, room) {
  const all = [...open, ...used.filter((r) => !open.includes(r))]
  const stay = all.filter((r, i) => i < room || open.includes(r))
  return { used: stay, forget: all.filter((r) => !stay.includes(r)) }
}
