// The settings, until the page is closed. graphics: 'auto', 'high', 'medium' or 'low'. level: what Automatic has found.
export function createSettings() {
  const listeners = new Set()
  let state = { graphics: 'auto', level: null, turning: true, sound: false, repeats: true }
  return {
    get: () => state,
    set: (fields) => {
      state = { ...state, ...fields }
      listeners.forEach((l) => l())
    },
    subscribe: (listener) => {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
    reload: () => {},
  }
}
