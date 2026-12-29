import { useSyncExternalStore } from 'react'
import { QUALITY, firstLevel, slower } from './quality.js'
import { createSettings } from './store.js'

export const settings = createSettings(() => window.localStorage)
// Another tab changed the settings.
window.addEventListener('storage', () => settings.reload())

const touch = navigator.maxTouchPoints > 0
const start = firstLevel({ touch, memory: navigator.deviceMemory })

// The choice in use: the student's own, or what Automatic has found.
export const levelOf = ({ graphics, level }) => (graphics === 'auto' ? (level ?? start) : graphics)

export const useSettings = () => useSyncExternalStore(settings.subscribe, settings.get)
export const useQuality = () => QUALITY[levelOf(useSettings())]

// A picture took this many milliseconds. True when Automatic now uses a lower choice.
export function tookLong(ms) {
  const now = settings.get()
  if (now.graphics !== 'auto') return false
  const level = levelOf(now)
  const next = slower(level, ms)
  if (next === level) return false
  settings.set({ level: next })
  return true
}
