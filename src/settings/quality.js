// How the 3D model is drawn. The parts, their shapes, colors and signs are the same in every choice.
// dpr: at most this many points per screen point. shadow: size of the shadow picture, 0 for none.
// pores: fine skin. reflections: light from all sides, reflected softly. Without it there is a simple lamp.
// turning: the model may move behind the menus. twigs: how much of the finest small branches
// is drawn, from 0 to 1. The main ones are always there. rims: how many steps the glow of a selected part has.
export const QUALITY = {
  high: { dpr: 2, shadow: 2048, pores: true, reflections: true, turning: true, twigs: 1, rims: 7 },
  medium: { dpr: 1.5, shadow: 1024, pores: true, reflections: true, turning: true, twigs: 0.4, rims: 4 },
  low: { dpr: 1, shadow: 0, pores: false, reflections: false, turning: false, twigs: 0, rims: 2 },
}
const ORDER = ['high', 'medium', 'low']

export const SLOW = 28 // one picture may take this many milliseconds, or turning the hand is not smooth
const VERY_SLOW = 70

// Automatic: which choice to use after a picture took this long. It only ever goes down.
export function slower(level, ms) {
  if (ms <= SLOW) return level
  if (ms > VERY_SLOW) return 'low'
  return ORDER[Math.min(ORDER.indexOf(level) + 1, ORDER.length - 1)]
}

// Where Automatic starts on a device it does not know yet. Phones with little memory also have a weak graphics card,
// and starting high would make them prepare everything twice. memory: in GB, unknown in some browsers.
export const firstLevel = ({ touch, memory }) => (touch && memory <= 4 ? 'medium' : 'high')

// Watches a moving picture. Give it the seconds since the last one. Returns milliseconds when it has seen enough
// pictures to judge, otherwise null. Long pauses, such as another browser tab, do not count.
export function createWatch(count = 45, skip = 10) {
  let times = []
  let seen = 0
  return {
    reset() {
      times = []
      seen = 0
    },
    add(seconds) {
      if (seconds > 0.5) return null
      if (++seen <= skip) return null
      times.push(seconds * 1000)
      if (times.length < count) return null
      const middle = times.sort((a, b) => a - b)[Math.floor(count / 2)]
      times = []
      return middle
    },
  }
}
