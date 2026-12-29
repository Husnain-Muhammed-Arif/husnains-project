// The notes of all parts load when they are first needed, to keep the app quick to open.
let notes
export function loadNotes() {
  notes ??= import('../data/notes/index.js').catch((error) => {
    notes = null // the next time, try again
    throw error
  })
  return notes
}
