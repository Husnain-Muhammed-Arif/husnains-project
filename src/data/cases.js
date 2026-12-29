// The real cases are not part of this copy. This example shows the form.
// answers: the first one is right. The app shuffles them. part: glows after the answer.
export const CASES = [
  {
    id: 'case-example',
    region: 'left-hand',
    title: 'Example',
    part: 'scaphoid',
    story: 'This is an example, so that the screen works. The real cases are not part of this copy.',
    question: 'Which of these is a bone?',
    answers: ['Scaphoid', 'Ulnar nerve', 'Radial artery', 'Supinator'],
    why: ['The others are a nerve, an artery and a muscle.'],
    from: [],
  },
]

export const caseById = new Map(CASES.map((c) => [c.id, c]))
