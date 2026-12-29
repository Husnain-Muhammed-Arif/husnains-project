// The types of exams, in the order of the screen "Choose an exam". A new type starts with a row here.
// clock: seconds for each question, or nothing. pace: said instead of the clock. asks: what the student chooses on the page of the exam before it starts:
// 'parts' (which region, what it covers), 'organs' (which organs), 'topics' (which kinds of topics) 'places' (only which region) or 'players' (names and lives, and the same as parts). See ExamSetup in Exam.jsx.
// fresh: gets the bouncing label New. Take it away when the next update brings something newer.
// The organ quiz and the topic quiz ask the same kind of questions, so in session.js both are 'organ'.
import { QUESTIONS } from '../data/organ-questions.js'
import { organById } from '../data/organs.js'
import { SECONDS } from './session.js'

const isOrgan = (q) => organById.get(q.organ).kind === 'organ'
export const ORGAN_QUESTIONS = QUESTIONS.filter(isOrgan)
export const TOPIC_QUESTIONS = QUESTIONS.filter((q) => !isOrgan(q))

export const EXAM_KINDS = [
  { id: 'potato', name: 'Hot potato', text: 'A party game for 2 to 8 players and one phone. Name the part and pass it on before the boom.', pace: 'Hidden timer', asks: 'players', fresh: true },
  { id: 'mystery', name: 'Mystery injury', text: 'The model is a patient. You work out what is injured.', asks: 'places', fresh: true },
  { id: 'name', name: 'Name it', text: 'A part glows. You name it.', clock: SECONDS.name, asks: 'parts' },
  { id: 'find', name: 'Find it', text: 'You get a name. You tap the part.', clock: SECONDS.find, asks: 'parts' },
  ...(ORGAN_QUESTIONS.length ? [{ id: 'organ', name: 'Organ quiz', text: 'How does an organ work, and what happens if it goes wrong?', asks: 'organs' }] : []),
  ...(TOPIC_QUESTIONS.length ? [{ id: 'topic', name: 'Topic quiz', text: 'How do muscles, nerves and joints work together, and what happens if one fails?', asks: 'topics' }] : []),
]
export const examKindById = new Map(EXAM_KINDS.map((k) => [k.id, k]))
export const clockOf = ({ clock, pace }) => (pace ?? (clock ? `${clock} seconds each` : 'No clock'))
