import { useEffect, useRef } from 'react'
import { injuryById } from '../data/injuries.js'
import { partById } from '../data/parts.js'
import { DONE } from '../data/regions.js'
import { statusOf } from '../injury/effects.js'
import { AREA_BUTTON, VIEWS } from '../injury/Injury.jsx'
import { SaveButton, SaveSelection } from '../notes/SaveButton.jsx'
import BookPages from '../study/BookPages.jsx'
import { cluesOf, findingOf, injuryName, mysteriesIn } from './mystery.js'
import { Choices, nameOf, Places, Progress, StartButtons } from './pieces.jsx'
import { CLUE_COSTS, FULL } from './session.js'

export function MysterySetup({ places, onPlaces, onStart }) {
  return (
    <>
      <p>
        Dark muscles do not work, and you can look for numb skin. Tap a part to examine it. A mystery is worth {FULL} points, and each clue
        costs {CLUE_COSTS}.
      </p>
      <Places places={places} onPlaces={onPlaces} count={(where) => mysteriesIn(where).length} />
      <p>Mysteries you miss come back later. Only first tries give points.</p>
      <StartButtons parts={mysteriesIn(places.length ? places : DONE)} word="mysteries" kind="mystery" onStart={(list, count, kind) => onStart(list, count, kind, list)} />
      <p className="caution">For study only, not for treating patients.</p>
    </>
  )
}

// injury: what the model shows now, from secretOf() before the answer and complete after it.
// partId: the part the student has tapped.
export function ExamMystery({ session, injury, view, onView, partId, nextArea, onTurn, onArea, onClue, onAnswer, onNext, onOpen, onEnd }) {
  const { queue, phase, correct, turn, clues, returning, points } = session
  const id = queue[0]
  const { short, cause, from, gap } = injuryById.get(id)
  const all = cluesOf(id)
  const target = { on: 'injury', ref: id }
  const answered = phase === 'answered'
  const panel = useRef(null)
  const title = useRef(null)
  const result = useRef(null)
  const newest = useRef(null)
  useEffect(() => {
    if (answered) {
      result.current.focus({ preventScroll: true })
      result.current.scrollIntoView({ block: 'start' })
    } else {
      panel.current.scrollTop = 0
      title.current.focus({ preventScroll: true })
    }
  }, [answered, turn])
  useEffect(() => {
    if (clues > 0) newest.current?.scrollIntoView({ block: 'nearest' })
  }, [clues])

  const part = partById.get(partId)
  const status = part && statusOf(part, injury, injury)
  const finding = status && findingOf(status.state)

  return (
    <section className="panel case mystery" ref={panel} aria-labelledby="question">
      <Progress session={session} onEnd={onEnd} />
      <div className="mystery-head">
        <h2 id="question" ref={title} tabIndex={-1}>
          What is injured?
        </h2>
        {!answered && clues < all.length && (
          <button type="button" className="button" onClick={onClue}>
            {clues === 0 ? 'Show a clue' : 'Another clue'}
            {!returning && <small>−{CLUE_COSTS}</small>}
          </button>
        )}
      </div>
      {injury.type === 'nerve' && (
        <div className="injury-views" role="group" aria-label="What to show on the model">
          {VIEWS.map((v) => (
            <button key={v.id} type="button" className={`button ${v.id === view ? 'button-main' : ''}`} aria-pressed={v.id === view} onClick={() => onView(v.id)}>
              {v.name}
            </button>
          ))}
        </div>
      )}
      <div className="find-buttons">
        <button type="button" className="button" onClick={onTurn}>
          Turn over
        </button>
        {nextArea && (
          <button type="button" className="button" onClick={onArea}>
            {AREA_BUTTON[nextArea]}
          </button>
        )}
      </div>
      <p className="examined" aria-live="polite">
        {part ? (
          <>
            <strong>{part.name}</strong>
            <span className={finding ? 'examined-bad' : ''}>{finding ?? 'Healthy'}</span>
          </>
        ) : (
          'Tap any part of the model to examine it.'
        )}
      </p>
      {clues > 0 && (
        <dl className="clues">
          {all.slice(0, clues).map(({ name, text }, i) => (
            <div key={text} ref={i === clues - 1 ? newest : null}>
              <dt>{name}</dt>
              <dd>{text}</dd>
            </div>
          ))}
        </dl>
      )}
      <Choices session={session} label={(choice) => nameOf(choice, 'mystery')} onAnswer={onAnswer} />
      {answered && (
        <div className="case-result">
          <h3 ref={result} tabIndex={-1}>
            {correct ? `Correct.${returning ? '' : ` ${points[id]} points.`}` : 'Not quite. This mystery will come back.'}
          </h3>
          {!correct && <p>It is: {injuryName(injuryById.get(id))}.</p>}
          <p>{short}</p>
          <p>{cause}</p>
          <button type="button" className="button button-main" onClick={onNext}>
            Next
          </button>
          <button type="button" className="button" onClick={() => onOpen(id)}>
            Open this injury
          </button>
          <SaveButton target={target} what={nameOf(id, 'mystery')} label="Save this injury" />
          <SaveSelection panel={panel} target={target} />
          {from && <BookPages from={from} gap={gap} />}
        </div>
      )}
    </section>
  )
}
