import { useEffect, useRef, useState } from 'react'
import { caseById } from '../data/cases.js'
import { injuryById } from '../data/injuries.js'
import { questionById } from '../data/organ-questions.js'
import { partById } from '../data/parts.js'
import { DONE, regionById } from '../data/regions.js'
import { useSettings } from '../settings/useSettings.js'
import { injuryName } from './mystery.js'
import { rightChoice } from './session.js'

// The pieces that several exams share.

export const ONE = {
  bones: 'bone',
  ligaments: 'ligament or band',
  muscles: 'muscle',
  nerves: 'nerve',
  arteries: 'artery',
  veins: 'vein',
  organs: 'organ',
}

export function Clock({ seconds, running, onTimeout }) {
  const [left, setLeft] = useState(seconds)
  const timeout = useRef(onTimeout)
  useEffect(() => {
    timeout.current = onTimeout
  })

  useEffect(() => {
    if (!running) return undefined
    const end = performance.now() + seconds * 1000
    const id = setInterval(() => {
      const ms = end - performance.now()
      setLeft(Math.max(0, Math.ceil(ms / 1000)))
      if (ms <= 0) {
        clearInterval(id)
        timeout.current()
      }
    }, 100)
    return () => clearInterval(id)
  }, [running, seconds])

  return (
    <div className={`clock ${left <= 3 ? 'clock-low' : ''}`}>
      <span role="timer">{left} s</span>
      <div className="clock-track">
        <div
          className="clock-bar"
          style={{ animationDuration: `${seconds}s`, animationPlayState: running ? 'running' : 'paused' }}
        />
      </div>
    </div>
  )
}

// Parts, cases, questions and injuries all have an ID and end up in the list of missed ones. An injury and a part can have the same one.
export const nameOf = (id, kind) => (kind === 'mystery' ? injuryName(injuryById.get(id)) : caseById.get(id)?.title ?? questionById.get(id)?.question ?? partById.get(id).name)

const WORD = { case: 'Case', organ: 'Question', mystery: 'Mystery' }

export function Progress({ session, onEnd }) {
  const { kind, queue, firstTry, returning, total } = session
  const { repeats } = useSettings() // the student can switch that line off
  const number = Object.keys(firstTry).length + (queue[0] in firstTry ? 0 : 1)
  return (
    <div className="progress">
      <span>{returning && repeats ? 'You missed this one earlier' : `${WORD[kind] ?? 'Part'} ${number} of ${total}`}</span>
      <button type="button" className="button button-plain" onClick={onEnd}>
        End exam
      </button>
    </div>
  )
}

export function StartButtons({ parts, word, kind, onStart }) {
  return (
    <div className="stack">
      <button type="button" className="button button-main" disabled={parts.length === 0} onClick={() => onStart(parts, 10, kind)}>
        Start with {Math.min(10, parts.length) || 10} {word}
      </button>
      {/* Keeps its place when it is not needed, so the list above does not jump while choosing. */}
      <button
        type="button"
        className="button"
        style={{ visibility: parts.length > 10 ? 'visible' : 'hidden' }}
        onClick={() => onStart(parts, parts.length, kind)}
      >
        Start with all {parts.length} {word}
      </button>
    </div>
  )
}

// The finished regions. Nothing picked means all of them. Picking one leaves only that one, and more can be added.
export function Places({ places, onPlaces, count }) {
  const toggle = (id) => onPlaces(places.includes(id) ? places.filter((p) => p !== id) : [...places, id])
  return (
    <fieldset className="topics places">
      <legend>Which region?</legend>
      <label className="topic">
        <input type="checkbox" checked={places.length === 0} onChange={() => onPlaces([])} />
        All regions
        {count && <span>{count(DONE)}</span>}
      </label>
      {DONE.map((id) => regionById.get(id)).map(({ id, name, side }) => (
        <label key={id} className="topic">
          <input type="checkbox" checked={places.includes(id)} onChange={() => toggle(id)} />
          {side ? `${side} ${name.toLowerCase()}` : name}
          {count && <span>{count([id])}</span>}
        </label>
      ))}
    </fieldset>
  )
}

// Four answers, by click or with the keys 1 to 4. After the answer, the right one is marked.
export function Choices({ session, label, onAnswer }) {
  const { choices, phase, picked } = session
  const answered = phase === 'answered'
  const right = rightChoice(session)

  useEffect(() => {
    if (answered) return undefined
    const onKey = (e) => {
      const choice = choices[Number(e.key) - 1]
      if (choice && !e.repeat) onAnswer(choice)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [answered, choices, onAnswer])

  const mark = (choice) => {
    if (!answered) return ''
    if (choice === right) return 'choice-right'
    return choice === picked ? 'choice-wrong' : 'choice-dim'
  }

  return (
    <div className="stack choices">
      {choices.map((choice, i) => (
        <button
          key={choice}
          type="button"
          className={`button choice ${mark(choice)}`}
          disabled={answered}
          onClick={() => onAnswer(choice)}
        >
          <span className="choice-key" aria-hidden="true">
            {answered && choice === right ? '✓' : answered && choice === picked ? '✕' : i + 1}
          </span>
          {label(choice)}
        </button>
      ))}
    </div>
  )
}
