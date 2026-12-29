import { useEffect, useRef } from 'react'
import { INJURIES, injuryById } from '../data/injuries.js'
import { PHOTOS } from '../data/photos.js'
import { partById } from '../data/parts.js'
import { INJURY_SECTIONS } from '../notes/content.js'
import { SavableTitle, SaveButton, SaveSelection, ScrollTo } from '../notes/SaveButton.jsx'
import ArmSwitch from '../study/ArmSwitch.jsx'
import BookPages from '../study/BookPages.jsx'
import { SheetHandle } from '../study/Sheet.jsx'
import { Linked } from '../study/Study.jsx'
import { safeSigns } from '../exam/mystery.js'
import { statusOf } from './effects.js'
import { SIGNS, signsIn } from './labels.js'
import './injury.css'

// The types of injury, with the groups in each. Only the nerves have more than one group.
const TYPES = [
  { id: 'nerve', name: 'Nerves' },
  { id: 'tendon', name: 'Muscles and tendons' },
  { id: 'bone', name: 'Bones' },
  { id: 'ligament', name: 'Ligaments' },
  { id: 'disc', name: 'Discs and nerve roots' },
  { id: 'cord', name: 'Spinal cord' },
  { id: 'artery', name: 'Arteries' },
  { id: 'vein', name: 'Veins' },
  { id: 'heart', name: 'Heart' },
  { id: 'lung', name: 'Lungs' },
  { id: 'pipe', name: 'Esophagus' },
  { id: 'hernia', name: 'Abdominal wall' },
  { id: 'gut', name: 'Stomach and intestines' },
  { id: 'solid', name: 'Liver, pancreas, spleen' },
  { id: 'kidney', name: 'Kidneys' },
  { id: 'bladder', name: 'Bladder' },
].map((t) => {
  const injuries = INJURIES.filter((i) => (i.list ?? i.type) === t.id)
  const groups = [...new Set(injuries.map((i) => i.group))]
  return { ...t, count: injuries.length, groups: groups.map((g) => [g, injuries.filter((i) => i.group === g)]) }
})
export const VIEWS = [
  { id: 'works', name: 'What stops working' },
  { id: 'skin', name: 'What goes numb' },
]

// The button names the view it goes to.
export const AREA_BUTTON = { all: 'See whole arm', upper: 'See upper arm', hand: 'See hand', forearm: 'See forearm', close: 'Look closer', reach: 'See the muscle too', chest: 'See whole chest', abdomen: 'See whole abdomen', back: 'See whole back', pelvis: 'See whole pelvis' }

// What the signs on the hand mean. Lists only those that can be seen now.
export function SignKey({ injury, view }) {
  const seen = signsIn(injury, view)
  return (
    <ul className="sign-key" aria-label="What the signs mean">
      {(injury.secret ? safeSigns(seen, injury) : seen).map((id) => (
        <li key={id} className={`sign sign-${id}`}>
          {SIGNS[id]}
        </li>
      ))}
    </ul>
  )
}

// lastId: the injury that was open before, so the list opens at the same place.
export function InjuryList({ lastId, onPick }) {
  const last = useRef(null)
  const title = useRef(null)
  useEffect(() => {
    if (last.current) last.current.scrollIntoView({ block: 'center' })
    ;(last.current ?? title.current).focus({ preventScroll: true })
  }, [])

  return (
    <section className="panel study" aria-labelledby="injuries-title">
      <div className="injury-head">
        <h2 id="injuries-title" ref={title} tabIndex={-1}>
          Injury mode
        </h2>
        <p>Choose an injury. Labels on the model show what is hurt and what stops working.</p>
      </div>
      <nav className="injury-types" aria-label="Type of injury">
        {TYPES.map((t) => (
          <button
            key={t.id}
            type="button"
            className="button"
            onClick={() => document.getElementById(`type-${t.id}`).scrollIntoView({ block: 'start' })}
          >
            {t.name} ({t.count})
          </button>
        ))}
      </nav>
      {TYPES.map((t) => (
        <section key={t.id} id={`type-${t.id}`} className="injury-type">
          <h3>{t.name}</h3>
          {t.groups.map(([group, injuries]) => (
            <div key={group}>
              {t.groups.length > 1 && <h4>{group}</h4>}
              <div className="stack">
                {injuries.map((i) => (
                  <button
                    key={i.id}
                    ref={i.id === lastId ? last : null}
                    type="button"
                    className="button choice"
                    onClick={() => onPick(i.id)}
                  >
                    {i.name}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </section>
      ))}
      <p className="caution">For study only, not for treating patients.</p>
    </section>
  )
}

// section: one of INJURY_SECTIONS.
function Points({ id, section, items, onLink }) {
  if (!items?.length) return null
  return (
    <section>
      <SavableTitle target={{ on: 'injury', ref: id, section }}>{INJURY_SECTIONS[section]}</SavableTitle>
      <ul>
        {items.map((text) => (
          <li key={text}>
            <Linked text={text} onLink={onLink} />
          </li>
        ))}
      </ul>
    </section>
  )
}

function Photo({ id }) {
  const { file, alt, caption, by, license, licenseUrl, page } = PHOTOS[id]
  return (
    <figure className="photo">
      <img src={`${import.meta.env.BASE_URL}photos/${file}`} alt={alt} />
      <figcaption>
        {caption}{' '}
        <small>
          Photo:{' '}
          <a href={page} target="_blank" rel="noreferrer">
            {by}
          </a>
          ,{' '}
          {licenseUrl ? (
            <a href={licenseUrl} target="_blank" rel="noreferrer">
              {license}
            </a>
          ) : (
            license
          )}
          .
        </small>
      </figcaption>
    </figure>
  )
}

// arm: left or right, only when the injury is in an arm. Then the student can change it.
// partId: the part that was tapped. onPart: a part name in the text was pressed.
// section: go to this section at once, because a saved note was opened.
export function InjuryPanel({ id, sheet, onSheet, section, effects, view, onView, nextArea, onTurn, onArea, partId, onPart, onStudy, onList, listText, arm, onArm }) {
  const injury = injuryById.get(id)
  const { type, name, group, cause, lost, works, sign, tests, vary, outside, from, gap, short } = injury
  const panel = useRef(null)
  const title = useRef(null)
  useEffect(() => {
    title.current.focus({ preventScroll: true })
  }, [])
  // The answer about a tapped part stands at the top.
  useEffect(() => {
    if (partId) panel.current.scrollTop = 0
  }, [partId])

  const part = partById.get(partId)
  const status = part && statusOf(part, injury, effects)

  return (
    <aside className="panel study injury" ref={panel} aria-labelledby="injury-title">
      <div className="study-bar">
        <SheetHandle size={sheet} onSize={onSheet} />
        <button type="button" className="button" onClick={onList}>
          {listText}
        </button>
        {arm && <ArmSwitch arm={arm} onArm={onArm} />}
        <SaveButton target={{ on: 'injury', ref: id }} what={name} />
      </div>
      <div>
        <h2 id="injury-title" ref={title} tabIndex={-1}>
          {name}
        </h2>
        <p>{group}</p>
      </div>
      <p className="injury-short">{short}</p>
      {type === 'nerve' && (
        <div className="injury-views" role="group" aria-label="What to show on the model">
          {VIEWS.map((v) => (
            <button
              key={v.id}
              type="button"
              className={`button ${v.id === view ? 'button-main' : ''}`}
              aria-pressed={v.id === view}
              onClick={() => onView(v.id)}
            >
              {v.name}
            </button>
          ))}
        </div>
      )}
      <div className="status-box" aria-live="polite">
        {part ? (
          <>
            <h3>{part.name}</h3>
            <p className={`sign sign-${status.state === 'healthy' && part.layer === 'muscles' ? 'fit' : status.state}`}>{status.title}</p>
            {status.lines.map((line) => (
              <p key={line}>{line}</p>
            ))}
            <button type="button" className="part-link" onClick={() => onStudy(part.id)}>
              Study this part
            </button>
          </>
        ) : (
          <p>Tap any part to see if it still works, and why.</p>
        )}
      </div>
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
      {outside && <p>{outside}</p>}
      <p>{cause}</p>
      <Points id={id} section="lost" items={lost} onLink={onPart} />
      <Points id={id} section="works" items={works} onLink={onPart} />
      {sign && (
        <section>
          <SavableTitle target={{ on: 'injury', ref: id, section: 'sign' }}>{`${INJURY_SECTIONS.sign}: ${sign.name}`}</SavableTitle>
          <p>{sign.text}</p>
          {[sign.photo ?? []].flat().map((id) => (
            <Photo key={id} id={id} />
          ))}
        </section>
      )}
      <Points id={id} section="tests" items={tests} onLink={onPart} />
      {vary && (
        <section>
          <SavableTitle target={{ on: 'injury', ref: id, section: 'vary' }}>{INJURY_SECTIONS.vary}</SavableTitle>
          <p>
            <Linked text={vary} onLink={onPart} />
          </p>
        </section>
      )}
      <p className="caution">
        The model does not move, and broken or loose bones stay in their normal place: the labels and the text say
        what changes. The model shows a complete injury; many real ones are milder.
        {type === 'lung' && ' A collapsed lung keeps its normal size here, and nothing is moved aside.'}
        {type === 'nerve' && ' Skin borders are approximate and differ between people.'}
      </p>
      <p className="caution">For study only, not for treating patients.</p>
      {from && <BookPages from={from} gap={gap} />}
      <ScrollTo section={section} />
      <SaveSelection panel={panel} target={{ on: 'injury', ref: id }} />
    </aside>
  )
}
