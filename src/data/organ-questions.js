// The real questions are not part of this copy. These examples show the form.
// kind: 'order': `steps` in the right order. 'match': `pairs`. 'if' and 'how': `answers`, the first is right.
export const QUESTIONS = ['heart', 'lungs', 'food-pipe', 'thymus'].map((organ) => ({
  id: `example-${organ}`,
  organ,
  kind: 'order',
  part: { heart: 'left-ventricle', lungs: 'trachea', 'food-pipe': 'esophagus', thymus: 'thymus' }[organ],
  question: 'This is an example. Put the numbers in order.',
  steps: ['One', 'Two', 'Three'],
  why: ['The real questions are not part of this copy.'],
  from: [],
}))

export const questionById = new Map(QUESTIONS.map((q) => [q.id, q]))

export const QUESTION_KINDS = { order: 'Put in order', match: 'Match them', if: 'What happens if', how: 'How it works' }

export const rightAnswer = (q) => q.steps?.map((s, i) => `${i + 1}. ${s}`) ?? q.pairs?.map(([a, b]) => `${a}: ${b}`) ?? [q.answers[0]]
