import { useEffect, useRef, useState } from 'react'
import { CASES, caseById } from '../data/cases.js'
import { QUESTION_KINDS, questionById } from '../data/organ-questions.js'
import { KINDS, ORGANS, organById } from '../data/organs.js'
import { HARD_TO_TAP, isIn, LAYERS, modelOf, PARTS, partById } from '../data/parts.js'
import { DONE } from '../data/regions.js'
import { SaveButton, SaveSelection } from '../notes/SaveButton.jsx'
import SaveMissed from '../notes/SaveMissed.jsx'
import BookPages from '../study/BookPages.jsx'
import { clockOf, examKindById, ORGAN_QUESTIONS, TOPIC_QUESTIONS } from './kinds.js'
import { MysterySetup } from './Mystery.jsx'
import { PartySetup, PotatoResult } from './Potato.jsx'
import { Choices, Clock, nameOf, ONE, Places, Progress, StartButtons } from './pieces.jsx'
import { FULL, points, SECONDS, rightChoice, score } from './session.js'
import './exam.css'

// Skin areas such as the thumb are too easy to ask about.
const EXAM_LAYERS = LAYERS.filter((l) => l.id !== 'skin').sort((a, b) => (a.id === 'organs') - (b.id === 'organs') || LAYERS.indexOf(b) - LAYERS.indexOf(a))
const casesIn = (where) => CASES.filter((c) => where.map(modelOf).includes(c.region))

export function CasesSetup({ places, onPlaces, onStart }) {
  return (
    <section className="panel setup" aria-labelledby="setup-title">
      <h2 id="setup-title">Cases mode</h2>
      <p>You read a patient story and choose from 4 answers. There is no clock. After your answer, the part glows on the model.</p>
      <p>Cases you miss come back later. Your score counts first tries only.</p>
      <Places places={places} onPlaces={onPlaces} count={(where) => casesIn(where).length} />
      <StartButtons parts={casesIn(places.length ? places : DONE)} word="cases" kind="case" onStart={onStart} />
      <p className="caution">
        The patients are invented. For study only, not for treating patients.
      </p>
    </section>
  )
}

// The organ quiz lets the student choose organs, the topic quiz kinds of topics. idOf: which of them a question belongs to.
const QUIZZES = {
  organs: { questions: ORGAN_QUESTIONS, rows: ORGANS, idOf: (q) => q.organ, ask: 'Which organs?', all: 'All organs' },
  topics: { questions: TOPIC_QUESTIONS, rows: KINDS, idOf: (q) => organById.get(q.organ).kind, ask: 'Which topics?', all: 'All topics' },
}

// Nothing picked means all of them, as with the regions.
function Quiz({ asks, picked, onPicked, onStart }) {
  const { questions, rows, idOf, ask, all } = QUIZZES[asks]
  const of = (ids) => questions.filter((q) => ids.length === 0 || ids.includes(idOf(q)))
  const toggle = (id) => onPicked(picked.includes(id) ? picked.filter((o) => o !== id) : [...picked, id])
  return (
    <>
      <fieldset className="topics">
        <legend>{ask}</legend>
        <label className="topic">
          <input type="checkbox" checked={picked.length === 0} onChange={() => onPicked([])} />
          {all}
          <span>{questions.length}</span>
        </label>
        {rows.filter(({ id }) => of([id]).length).map(({ id, name }) => (
          <label key={id} className="topic">
            <input type="checkbox" checked={picked.includes(id)} onChange={() => toggle(id)} />
            {name}
            <span>{of([id]).length}</span>
          </label>
        ))}
      </fieldset>
      <p>Questions you miss come back later. Your score counts first tries only.</p>
      <StartButtons parts={of(picked)} word="questions" kind="organ" onStart={(list, count, kind) => onStart(list, count, kind, list)} />
    </>
  )
}

// party: the players of a party game, which has the same choices of region and layers.
function PartsExam({ kind, places, onPlaces, chosen, onChosen, onStart, party, onParty, onPlay }) {
  const where = places.length ? places : DONE
  const inPlace = PARTS.filter((p) => isIn(p, where))
  const parts = inPlace.filter((p) => chosen.includes(p.layer) && !(kind === 'find' && HARD_TO_TAP.has(p.id)))
  // A small region still needs four choices, so the wrong ones may come from its neighbours.
  const begin = (list, count, k) => onStart(list, count, k, PARTS.filter((p) => chosen.includes(p.layer)))
  const play = () => onPlay(parts, PARTS.filter((p) => chosen.includes(p.layer)))
  const toggle = (id) => onChosen(chosen.includes(id) ? chosen.filter((c) => c !== id) : [...chosen, id])

  return (
    <>
      {party && <PartySetup party={party} onParty={onParty} />}
      <Places places={places} onPlaces={onPlaces} />
      <fieldset className="topics">
        <legend>What should the {party ? 'game' : 'exam'} cover?</legend>
        {EXAM_LAYERS.filter((l) => l.id !== 'organs' || inPlace.some((p) => p.layer === 'organs')).map((l) => (
          <label key={l.id} className="topic">
            <input type="checkbox" checked={chosen.includes(l.id)} onChange={() => toggle(l.id)} />
            {l.name}
            <span>{inPlace.filter((p) => p.layer === l.id).length}</span>
          </label>
        ))}
      </fieldset>
      {party ? (
        <button type="button" className="button button-main" disabled={parts.length === 0} onClick={play}>
          Start the game
        </button>
      ) : (
        <>
          <p>Parts you miss come back later. Your score counts first tries only.</p>
          <StartButtons parts={parts} word="parts" kind={kind} onStart={begin} />
        </>
      )}
    </>
  )
}

// The page of one exam, with only the choices that belong to it. kind: from kinds.js.
// chosen: the layers, organs and topics, kept while the student looks at another exam.
export function ExamSetup({ kind, chosen, onChosen, places, onPlaces, onStart, onOther, party, onParty, onPlay }) {
  const exam = examKindById.get(kind)
  const { name, text, asks } = exam
  const title = useRef(null)
  useEffect(() => title.current?.focus({ preventScroll: true }), [])
  return (
    <section className="panel setup" aria-labelledby="setup-title">
      <button type="button" className="button other-exam" onClick={onOther}>
        Other exam
      </button>
      <h2 id="setup-title" ref={title} tabIndex={-1}>
        {name}
      </h2>
      <p>
        {text} {clockOf(exam)}.
      </p>
      {QUIZZES[asks] ? (
        <Quiz asks={asks} picked={chosen[asks]} onPicked={(ids) => onChosen({ ...chosen, [asks]: ids })} onStart={onStart} />
      ) : asks === 'places' ? (
        <MysterySetup places={places} onPlaces={onPlaces} onStart={onStart} />
      ) : (
        <PartsExam kind={kind} places={places} onPlaces={onPlaces} chosen={chosen.layers} onChosen={(layers) => onChosen({ ...chosen, layers })} onStart={onStart} {...(asks === 'players' && { party, onParty, onPlay })} />
      )}
    </section>
  )
}

// loaded: the glowing part is on screen. Until then the clock waits.
export function ExamQuestion({ session, loaded, onAnswer, onNext, onEnd }) {
  const { queue, phase, picked, correct, turn } = session
  const id = queue[0]
  const answered = phase === 'answered'
  const title = useRef(null)
  const nextButton = useRef(null)

  useEffect(() => {
    ;(answered ? nextButton : title).current?.focus()
  }, [answered, turn])

  return (
    <section className="panel" aria-labelledby="question">
      <Progress session={session} onEnd={onEnd} />
      <Clock key={turn} seconds={SECONDS.name} running={loaded && !answered} onTimeout={() => onAnswer(null)} />
      <h2 id="question" ref={title} tabIndex={-1}>
        Which {ONE[partById.get(id).layer]} is glowing?
      </h2>
      <Choices session={session} label={(choice) => nameOf(choice)} onAnswer={onAnswer} />
      <div className="feedback">
        <p aria-live="assertive">
          {answered && (correct ? 'Correct.' : `${picked ? 'Not quite' : 'Time ran out'}. It will come back.`)}
          {answered && !correct && <span className="sr-only"> It is the {partById.get(id).name}.</span>}
        </p>
        {answered && (
          <button ref={nextButton} type="button" className="button button-main" onClick={onNext}>
            Next
          </button>
        )}
      </div>
    </section>
  )
}

// A patient story. The model shows the part only after the answer, so it gives nothing away.
export function ExamCase({ session, onAnswer, onNext, onStudy, onEnd }) {
  const { queue, phase, correct, turn } = session
  const { title: name, story, question, why, part, from, gap } = caseById.get(queue[0])
  const target = { on: 'case', ref: queue[0] }
  const answered = phase === 'answered'
  const panel = useRef(null)
  const title = useRef(null)
  const result = useRef(null)

  useEffect(() => {
    if (answered) {
      result.current.focus({ preventScroll: true })
      result.current.scrollIntoView({ block: 'start' })
    } else {
      panel.current.scrollTop = 0
      title.current.focus({ preventScroll: true })
    }
  }, [answered, turn])

  return (
    <section className="panel case" ref={panel} aria-labelledby="question">
      <Progress session={session} onEnd={onEnd} />
      <p>{story}</p>
      <h2 id="question" ref={title} tabIndex={-1}>
        {question}
      </h2>
      <Choices session={session} label={(text) => text} onAnswer={onAnswer} />
      {answered && (
        <div className="case-result">
          <h3 ref={result} tabIndex={-1}>
            {correct ? 'Correct.' : 'Not quite. This case will come back.'}
          </h3>
          {!correct && <p>Right answer: {rightChoice(session)}.</p>}
          {why.map((text) => (
            <p key={text}>{text}</p>
          ))}
          <p>
            <span className="key key-part">Glowing: {partById.get(part).name}</span>
          </p>
          <button type="button" className="button button-main" onClick={onNext}>
            Next
          </button>
          <button type="button" className="button" onClick={() => onStudy(part)}>
            Study {partById.get(part).name}
          </button>
          <SaveButton target={target} what={name} label="Save this case" />
          <SaveSelection panel={panel} target={target} />
          <BookPages from={from} gap={gap} />
        </div>
      )}
    </section>
  )
}

// Things to put in order: tap them one after the other, and each gets its number.
function Order({ session, onAnswer }) {
  const { choices, phase, picked } = session
  const [taken, setTaken] = useState([])
  const answered = phase === 'answered'
  const right = rightChoice(session)
  if (answered) {
    return (
      <ol className="answer-list">
        {right.map((step, i) => (
          <li key={step} className={picked[i] === step ? 'was-right' : 'was-wrong'}>
            <span className="choice-key" aria-hidden="true">
              {i + 1}
            </span>
            {step}
            <span className="mark">{picked[i] === step ? '✓' : `You: ${picked.indexOf(step) + 1}`}</span>
          </li>
        ))}
      </ol>
    )
  }
  const tap = (step) => setTaken(taken.includes(step) ? taken.slice(0, taken.indexOf(step)) : [...taken, step])
  return (
    <>
      <p className="small-print">Tap them in the right order. Tap one again to take it back.</p>
      <div className="stack choices">
        {choices.map((step) => (
          <button key={step} type="button" className="button choice" aria-pressed={taken.includes(step)} onClick={() => tap(step)}>
            <span className="choice-key">{taken.includes(step) ? taken.indexOf(step) + 1 : ''}</span>
            {step}
          </button>
        ))}
      </div>
      <button type="button" className="button button-main" disabled={taken.length < choices.length} onClick={() => onAnswer(taken)}>
        Check
      </button>
    </>
  )
}

// Pairs: the marked thing on top gets the answer that is tapped below, and then the next one is marked.
function Match({ session, pairs, onAnswer }) {
  const { choices, phase, picked } = session
  const [given, setGiven] = useState(() => pairs.map(() => null))
  const [chosen, setChosen] = useState(null)
  if (phase === 'answered') {
    return (
      <ul className="answer-list">
        {pairs.map(([a, b], i) => (
          <li key={a} className={picked[i] === b ? 'was-right' : 'was-wrong'}>
            <span>
              <strong>{a}</strong>
              <br />
              {b}
              {picked[i] !== b && <span className="yours">You said: {picked[i]}</span>}
            </span>
            <span className="mark">{picked[i] === b ? '✓' : '✕'}</span>
          </li>
        ))}
      </ul>
    )
  }
  const empty = given.indexOf(null)
  const active = chosen ?? (empty < 0 ? null : empty)
  const give = (b) => {
    setGiven(given.map((g, i) => (i === active ? b : g === b ? null : g)))
    setChosen(null)
  }
  return (
    <>
      <div className="pairs">
        {pairs.map(([a], i) => (
          <button key={a} type="button" className="button choice" aria-pressed={i === active} onClick={() => setChosen(i)}>
            <span>
              <strong>{a}</strong>
              <br />
              {given[i] ?? '…'}
            </span>
          </button>
        ))}
      </div>
      <p className="small-print">{active === null ? 'All matched. Tap one above to change it.' : `What belongs to: ${pairs[active][0]}?`}</p>
      <div className="stack choices">
        {choices.map((b) => (
          <button key={b} type="button" className={`button choice ${given.includes(b) ? 'choice-dim' : ''}`} disabled={active === null} onClick={() => give(b)}>
            {b}
          </button>
        ))}
      </div>
      <button type="button" className="button button-main" disabled={empty >= 0} onClick={() => onAnswer(given)}>
        Check
      </button>
    </>
  )
}

// A question of the organ quiz. The organ is alone in view, and the part glows only after the answer.
export function ExamOrgan({ session, onAnswer, onNext, onStudy, onEnd }) {
  const { queue, phase, correct, turn } = session
  const { kind, organ, question, why, part, pairs, from } = questionById.get(queue[0])
  const target = { on: 'question', ref: queue[0] }
  const answered = phase === 'answered'
  const panel = useRef(null)
  const title = useRef(null)
  const result = useRef(null)

  useEffect(() => {
    if (answered) {
      result.current.focus({ preventScroll: true })
      result.current.scrollIntoView({ block: 'start' })
    } else {
      panel.current.scrollTop = 0
      title.current.focus({ preventScroll: true })
    }
  }, [answered, turn])

  const answerView =
    kind === 'order' ? (
      <Order key={turn} session={session} onAnswer={onAnswer} />
    ) : kind === 'match' ? (
      <Match key={turn} session={session} pairs={pairs} onAnswer={onAnswer} />
    ) : (
      <Choices session={session} label={(text) => text} onAnswer={onAnswer} />
    )
  return (
    <section className="panel case" ref={panel} aria-labelledby="question">
      <Progress session={session} onEnd={onEnd} />
      <p className="small-print">
        {organById.get(organ).name}: {QUESTION_KINDS[kind].toLowerCase()}
      </p>
      <h2 id="question" ref={title} tabIndex={-1}>
        {question}
      </h2>
      {!answered && answerView}
      {answered && (
        <div className="case-result">
          <h3 ref={result} tabIndex={-1}>
            {correct ? 'Correct.' : 'Not quite. This question will come back.'}
          </h3>
          {answerView}
          {why.map((text) => (
            <p key={text}>{text}</p>
          ))}
          <p>
            <span className="key key-part">Glowing: {partById.get(part).name}</span>
          </p>
          <button type="button" className="button button-main" onClick={onNext}>
            Next
          </button>
          <button type="button" className="button" onClick={() => onStudy(part)}>
            Study {partById.get(part).name}
          </button>
          <SaveButton target={target} what={question} label="Save this question" />
          <SaveSelection panel={panel} target={target} />
          <BookPages from={from} />
        </div>
      )}
    </section>
  )
}

// guessId: the part tapped so far. Its name stays hidden until the answer is given.
export function ExamFind({ session, loaded, guessId, peeled, nextArea, onAnswer, onHide, onUnhide, onTurn, onArea, onNext, onEnd }) {
  const { queue, phase, picked, correct, turn } = session
  const answered = phase === 'answered'
  const name = partById.get(queue[0]).name
  const title = useRef(null)
  const nextButton = useRef(null)
  useEffect(() => {
    ;(answered ? nextButton : title).current?.focus()
  }, [answered, turn])

  return (
    <section className="panel" aria-labelledby="question">
      <Progress session={session} onEnd={onEnd} />
      <Clock key={turn} seconds={SECONDS.find} running={loaded && !answered} onTimeout={() => onAnswer(null)} />
      <h2 id="question" ref={title} tabIndex={-1}>
        Find: <span className="wanted">{name}</span>
      </h2>
      {answered ? (
        <div className="stack" aria-live="assertive">
          {correct ? (
            <p>Correct.</p>
          ) : (
            <>
              <p>{picked ? 'Not quite' : 'Time ran out'}. It will come back.</p>
              <p>
                <span className="key key-part">{name}</span>
              </p>
              {picked && (
                <p>
                  <span className="key key-related">You tapped: {partById.get(picked).name}</span>
                </p>
              )}
            </>
          )}
          <button ref={nextButton} type="button" className="button button-main" onClick={onNext}>
            Next
          </button>
        </div>
      ) : (
        <>
          <p>{guessId ? 'Is it the orange one?' : 'Turn the model and tap the part.'}</p>
          <div className="find-buttons">
            <button
              type="button"
              className="button button-main"
              disabled={!guessId}
              onClick={() => onAnswer(guessId)}
            >
              This one
            </button>
            <button type="button" className="button" disabled={!guessId} onClick={onHide}>
              Hide it
            </button>
            <button type="button" className="button" onClick={onTurn}>
              Turn over
            </button>
            {nextArea && (
              <button type="button" className="button" onClick={onArea}>
                See {nextArea}
              </button>
            )}
            {peeled > 0 && (
              <button type="button" className="button" onClick={onUnhide}>
                Bring back hidden parts
              </button>
            )}
          </div>
        </>
      )}
    </section>
  )
}

const RESULT = { name: 'named', find: 'found', case: 'solved', organ: 'right', mystery: 'solved' }

// onOther: to the screen with all exams, if this one was started from there.
export function ExamResults({ session, newBest, shownId, onShow, onStudy, onAgain, againText, onOther, onOpen }) {
  const potato = session.kind === 'potato'
  const { right, answered, missed } = potato ? { right: 0, answered: 0, missed: session.missed } : score(session)
  const mystery = session.kind === 'mystery'
  const part = !mystery && partById.get(caseById.get(shownId)?.part ?? questionById.get(shownId)?.part ?? shownId)
  const title = useRef(null)
  useEffect(() => title.current?.focus(), [])

  return (
    <section className="panel" aria-labelledby="results-title">
      {potato ? (
        <PotatoResult game={session} title={title} />
      ) : (
        <h2 id="results-title" ref={title} tabIndex={-1} className="score">
          {answered === 0 ? 'Nothing answered' : mystery ? `${points(session)} points` : `${right} of ${answered}`}
        </h2>
      )}
      {answered > 0 && <p>{mystery ? `Out of ${answered * FULL}. ${right} of ${answered} ${RESULT.mystery}` : RESULT[session.kind]} on the first try{missed.length === 0 && '. Nothing missed!'}</p>}
      {newBest && <p className="new-best">New best score</p>}
      {missed.length > 0 && (
        <>
          <h3>{potato ? 'Parts that were missed' : 'Look at the ones you missed'}</h3>
          <ul className="missed">
            {missed.map((id) => (
              <li key={id}>
                <button
                  type="button"
                  className="button choice"
                  aria-pressed={id === shownId}
                  onClick={() => onShow(id)}
                >
                  {nameOf(id, session.kind)}
                </button>
              </li>
            ))}
          </ul>
          {part && (
            <button type="button" className="button" onClick={() => onStudy(part.id)}>
              Study {part.name}
            </button>
          )}
          {mystery && shownId && (
            <button type="button" className="button" onClick={() => onOpen(shownId)}>
              Open this injury
            </button>
          )}
          <SaveMissed missed={missed} kind={session.kind} />
        </>
      )}
      <div className="stack">
        <button type="button" className="button button-main" onClick={onAgain}>
          {againText}
        </button>
        {onOther && (
          <button type="button" className="button" onClick={onOther}>
            Other exam
          </button>
        )}
      </div>
    </section>
  )
}
