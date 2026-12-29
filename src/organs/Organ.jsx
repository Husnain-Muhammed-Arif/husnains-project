import { Suspense, useEffect, useRef, useState } from 'react'
import { CASES } from '../data/cases.js'
import { injuryById } from '../data/injuries.js'
import { QUESTIONS } from '../data/organ-questions.js'
import { TOURS } from '../data/organ-tours.js'
import { groupsOf } from '../data/organs.js'
import { partById } from '../data/parts.js'
import { SaveButton, SaveSelection } from '../notes/SaveButton.jsx'
import ArmSwitch from '../study/ArmSwitch.jsx'
import BookPages from '../study/BookPages.jsx'
import { SheetHandle } from '../study/Sheet.jsx'
import { Fold, Notes } from '../study/Study.jsx'
import './organs.css'

// The screens of Isolate mode: one organ or other topic, alone in view.

// "Back to rotator cuff". Only the first letter gets small, because of names in it.
export const backTo = ({ name, short = name }) => `Back to ${short[0].toLowerCase()}${short.slice(1)}`

const casesOf = (organ) => CASES.filter((c) => organ.cases.includes(c.id) || (organ.about ?? organ.parts).includes(c.part))

// A list that opens with a tap, with the number of things in it.
function Choices({ name, items, onPick }) {
  const [open, setOpen] = useState(false)
  if (!items.length) return null
  return (
    <Fold section={`${name} (${items.length})`} open={open} onToggle={() => setOpen(!open)}>
      <div className="stack">
        {items.map((i) => (
          <button key={i.id} type="button" className="button choice" onClick={() => onPick(i.id)}>
            {i.name ?? i.title}
          </button>
        ))}
      </div>
    </Fold>
  )
}

function Parts({ organ, onPick }) {
  const [open, setOpen] = useState(false)
  if (organ.parts.length === 1) {
    return (
      <button type="button" className="button" onClick={() => onPick(organ.parts[0])}>
        Notes of the {partById.get(organ.parts[0]).name.toLowerCase()} and its parts
      </button>
    )
  }
  return (
    <Fold section={`Parts (${organ.parts.length})`} open={open} onToggle={() => setOpen(!open)}>
      {groupsOf(organ).map(([group, parts]) => (
        <div key={group} className="organ-group">
          <h4>{group}</h4>
          <div className="stack">
            {parts.map((p) => (
              <button key={p.id} type="button" className="button choice" onClick={() => onPick(p.id)}>
                {p.name}
              </button>
            ))}
          </div>
        </div>
      ))}
    </Fold>
  )
}

// The page about one organ, while nothing is selected. section: go there at once, because a saved note was opened.
export function OrganPanel({ organ, sheet, onSheet, section, inside, onInside, withBones, onBones, onTurn, onTour, onQuiz, onPart, onInjury, onCase, onLink, onClose, closeText, arm, onArm }) {
  const panel = useRef(null)
  const title = useRef(null)
  const target = { on: 'organ', ref: organ.id }
  useEffect(() => title.current.focus({ preventScroll: true }), [organ])
  const questions = QUESTIONS.filter((q) => q.organ === organ.id)
  return (
    <aside className="panel study organ" ref={panel} aria-labelledby="organ-title">
      <div className="study-bar">
        <SheetHandle size={sheet} onSize={onSheet} />
        <button type="button" className="button" onClick={onClose}>
          {closeText}
        </button>
        <SaveButton target={target} what={organ.name} />
      </div>
      <h2 id="organ-title" ref={title} tabIndex={-1}>
        {organ.name}
      </h2>
      <div className="organ-tools">
        {TOURS[organ.id] && (
          <button type="button" className="button button-main" onClick={onTour}>
            How it works
          </button>
        )}
        {questions.length > 0 && (
          <button type="button" className="button button-main" onClick={() => onQuiz(questions)}>
            Quiz
          </button>
        )}
        {organ.inside && (
          <button type="button" className="button" aria-pressed={inside} onClick={() => onInside(!inside)}>
            {(organ.inside.words ?? ['See inside', 'See outside'])[inside ? 1 : 0]}
          </button>
        )}
        <button type="button" className="button" onClick={onTurn}>
          Turn over
        </button>
        {organ.bones && (
          <button type="button" className="button" aria-pressed={withBones} onClick={() => onBones(!withBones)}>
            {withBones ? 'Hide bones' : 'Show bones'}
          </button>
        )}
        {arm && <ArmSwitch arm={arm} onArm={onArm} />}
      </div>
      <p className="small-print">Tap a part for its name and notes.</p>
      <div className="organ-lists">
        <Parts organ={organ} onPick={onPart} />
        <Choices name="Injuries" items={organ.injuries.map((id) => injuryById.get(id))} onPick={onInjury} />
        <Choices name="Cases" items={casesOf(organ)} onPick={onCase} />
      </div>
      <Suspense fallback={<p>Loading notes…</p>}>
        <Notes id={organ.id} on="organ" section={section} onLink={onLink} />
      </Suspense>
      <SaveSelection panel={panel} target={target} />
    </aside>
  )
}

// How it works, one step at a time.
export function OrganTour({ organ, at, sheet, onSheet, onStep, onClose }) {
  const { name, steps, from } = TOURS[organ.id]
  const { title, text, part, also = [] } = steps[at]
  const heading = useRef(null)
  const panel = useRef(null)
  const target = { on: 'tour', ref: organ.id }
  useEffect(() => {
    panel.current.scrollTop = 0
    heading.current.focus({ preventScroll: true })
  }, [at])
  const last = at === steps.length - 1
  const next = () => (last ? onClose() : onStep(at + 1))
  return (
    <aside className="panel study tour" ref={panel} aria-labelledby="tour-title">
      <div className="study-bar">
        <SheetHandle size={sheet} onSize={onSheet} />
        <button type="button" className="button" disabled={at === 0} onClick={() => onStep(at - 1)}>
          Back
        </button>
        <button type="button" className="button button-main" onClick={next}>
          {last ? 'Done' : 'Next'}
        </button>
        <button type="button" className="button button-plain" onClick={onClose}>
          Close
        </button>
      </div>
      <div>
        <p className="small-print">
          {name}, step {at + 1} of {steps.length}
        </p>
        <h2 id="tour-title" ref={heading} tabIndex={-1}>
          {title}
        </h2>
      </div>
      <p className="tour-text">{text}</p>
      <p>
        <span className="key key-part">{partById.get(part).name}</span>
        {also.map((id) => (
          <span key={id} className="key key-related">
            {partById.get(id).name}
          </span>
        ))}
      </p>
      <SaveButton target={target} what={`${organ.name}: ${name}`} label="Save this tour" />
      <SaveSelection panel={panel} target={target} />
      <BookPages from={from} />
    </aside>
  )
}
