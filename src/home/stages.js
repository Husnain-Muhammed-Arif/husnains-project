// What the background of the home screen shows, one after the other, from the outside in. faded: see-through.
export const STAGES = [
  { id: 'skin', name: 'Skin', color: '#d9a27f', layers: ['skin', 'muscles', 'bones'] },
  { id: 'muscles', name: 'Muscles and tendons', color: '#a8413a', layers: ['muscles', 'bones'] },
  { id: 'organs', name: 'Organs', color: '#c77f8a', layers: ['organs', 'bones'], faded: ['bones'] },
  { id: 'vessels', name: 'Vessels and nerves', color: '#4a72c9', layers: ['veins', 'arteries', 'nerves', 'bones'], faded: ['bones'] },
  { id: 'bones', name: 'Bones', color: '#e8dcc2', layers: ['bones'] },
]
// The ligaments are in none of them, but the hand has them ready for the next screen.
export const HOME_LAYERS = [...new Set(STAGES.flatMap((s) => s.layers)), 'ligaments']
