import { use, Suspense, useEffect, useId, useRef, useState } from 'react'
import { headsOf, kindOf, partById, sideIn, wholeOf } from '../data/parts.js'
import { besidePart } from '../data/regions.js'
import { relatedTo } from '../data/relations.js'
import { SavableTitle, SaveButton, SaveSelection, ScrollTo } from '../notes/SaveButton.jsx'
import { withLinks } from './links.js'
import { loadNotes } from './loadNotes.js'
import { SheetHandle } from './Sheet.jsx'
import { Source } from './BookPages.jsx'
import { TWIG_LAYERS, TWIG_NOTE, TWIG_REGIONS } from '../data/twigs.js'
import '../exam/exam.css'
import './study.css'

// Not a button element: those cannot run on to the next line, and push the comma after them away.
function PartLink({ id, onLink, children }) {
  const press = (e) => {
    if (e.key !== 'Enter' && e.key !== ' ') return
    e.preventDefault()
    onLink(id)
  }
  return (
    <span role="button" tabIndex={0} className="part-link" onClick={() => onLink(id)} onKeyDown={press}>
      {children}
    </span>
  )
}

// A sentence in which the names of other parts can be tapped.
export function Linked({ text, id, onLink }) {
  return withLinks(text, id).map((piece, i) =>
    piece.id ? (
      <PartLink key={i} id={piece.id} onLink={onLink}>
        {piece.text}
      </PartLink>
    ) : (
      piece
    ),
  )
}

function Related({ id, onLink }) {
  return (
    <section className="related" aria-label="Connected parts">
      <p>
        <span className="key key-part">This part</span>
        <span className="key key-related">Connected to it</span>
      </p>
      {relatedTo(id).map(({ title, items }) => (
        <div key={title}>
          <h3>{title}</h3>
          <ul>
            {items.map((item) => (
              <li key={item.id}>
                <PartLink id={item.id} onLink={onLink}>
                  {partById.get(item.id).name}
                </PartLink>
                {item.note && <small> ({item.note})</small>}
              </li>
            ))}
          </ul>
        </div>
      ))}
      <p className="caution">Only parts that are in the model are listed.</p>
    </section>
  )
}

// The heads of this muscle as buttons, because a deep one is hard to tap on the model.
function Heads({ part, onPick }) {
  const heads = headsOf(part.id)
  if (!heads.length) return null
  const all = [{ id: wholeOf(part.id), short: `Whole ${kindOf(part)}` }, ...heads]
  return (
    <div className="heads" role="group" aria-label={`Parts of this ${kindOf(part)}`}>
      <p className="small-print">This {kindOf(part)} has {heads.length} parts. Pick one here, or tap the {kindOf(part)} twice on the model.</p>
      <div className="panel-tools">
        {all.map(({ id, short }) => (
          <button key={id} type="button" className="button" aria-pressed={id === part.id} onClick={() => onPick(id)}>
            {short}
          </button>
        ))}
      </div>
    </div>
  )
}

const ALWAYS_OPEN = 'Remember for exams'

// "Elbow: ..." gets its first words in bold.
function Point({ text, id, onLink }) {
  const [, lead, rest] = text.match(/^([^:.]{2,60}:) (.+)$/s) ?? []
  return (
    <li>
      {lead && <strong>{lead} </strong>}
      <Linked text={rest ?? text} id={id} onLink={onLink} />
    </li>
  )
}

// Points under a title, with the pages they come from.
function Points({ id, points, pages, onLink }) {
  return (
    <>
      <ul>
        {points.map((point) => (
          <Point key={point} text={point} id={id} onLink={onLink} />
        ))}
      </ul>
      <p className="pages">{pages}</p>
    </>
  )
}

// Opens with a tap. target: for the Save button, if it can be saved.
export function Fold({ target, section = target.section, open, onToggle, children }) {
  const box = useId()
  return (
    <section className="fold" data-section={section}>
      <h3>
        <button type="button" aria-expanded={open} aria-controls={box} onClick={onToggle}>
          {section}
        </button>
      </h3>
      <div id={box} hidden={!open}>
        {children}
        {target && <SaveButton small target={target} what={section} label="Save this section" />}
      </div>
    </section>
  )
}

// Notes written from the books only: key points first, the rest opens with a tap.
function BookNotes({ id, on, note, section, onLink }) {
  const [open, setOpen] = useState(() => new Set(section ? [section] : []))
  const folds = Object.keys(note.sections).filter((title) => title !== ALWAYS_OPEN)
  const all = folds.every((title) => open.has(title))
  const toggle = (title) => {
    const next = new Set(open)
    if (!next.delete(title)) next.add(title)
    setOpen(next)
  }
  return (
    <>
      <p className="pages">{note.factPages}</p>
      <section className="exam-points">
        <SavableTitle target={{ on, ref: id, section: ALWAYS_OPEN }}>{ALWAYS_OPEN}</SavableTitle>
        <Points id={id} points={note.sections[ALWAYS_OPEN]} pages={note.pages[ALWAYS_OPEN]} onLink={onLink} />
      </section>
      <div className="folds">
        <button type="button" className="button" onClick={() => setOpen(new Set(all ? [] : folds))}>
          {all ? 'Close all' : 'Open all'}
        </button>
        {folds.map((title) => (
          <Fold key={title} target={{ on, ref: id, section: title }} open={open.has(title)} onToggle={() => toggle(title)}>
            <Points id={id} points={note.sections[title]} pages={note.pages[title]} onLink={onLink} />
          </Fold>
        ))}
      </div>
    </>
  )
}

// on: 'part', or 'organ' for the page about a whole organ.
export function Notes({ id, on = 'part', section, onLink }) {
  const { noteFor, sourcesFor } = use(loadNotes())
  const page = on === 'organ' ? `organ-${id}` : id
  const note = noteFor(page)
  if (!note) return <p>Notes for this part are not written yet.</p>
  return (
    <>
      <p className="summary">
        <Linked text={note.summary} id={id} onLink={onLink} />
      </p>
      <dl className="facts">
        {Object.entries(note.facts).map(([label, text]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>
              <Linked text={text} id={id} onLink={onLink} />
            </dd>
          </div>
        ))}
      </dl>
      <BookNotes key={`${id} ${section}`} id={id} on={on} note={note} section={section} onLink={onLink} />
      <ScrollTo section={section} />
      <section>
        <h3>Sources</h3>
        <ul>
          {sourcesFor(page).map((source) => (
            <li key={source.name}>
              <Source {...source} />
            </li>
          ))}
        </ul>
        <p className="caution">For study only, not for treating patients.</p>
      </section>
    </>
  )
}

// regions: Previous and Next stay in these. onStep: Previous and Next. onLink: a part name in the notes. backId: the part the last link came from.
// section: go to this section at once, because a saved note was opened.
// among: Previous and Next go through these parts instead. onRelated: left out when an organ is shown alone.
export default function Study({ part, regions, among, sheet, onSheet, section, related, backId, onStep, onLink, onBack, onRelated, onClose, closeText }) {
  const panel = useRef(null)
  const title = useRef(null)
  const id = part?.id
  useEffect(() => {
    if (panel.current) panel.current.scrollTop = 0
    title.current?.focus({ preventScroll: true })
  }, [id])

  const same = among ?? (part ? besidePart(part, regions) : [])
  const at = same.indexOf(partById.get(wholeOf(id)))
  const step = (by) => onStep(same[(at + by + same.length) % same.length].id)

  return (
    <aside className="panel study" ref={panel} aria-label="Study notes">
      <div className="study-bar">
        <SheetHandle size={sheet} onSize={onSheet} />
        {part && same.length > 1 && (
          <>
            <button type="button" className="button" onClick={() => step(-1)}>
              Previous
            </button>
            <button type="button" className="button" onClick={() => step(1)}>
              Next
            </button>
          </>
        )}
        <button type="button" className="button button-plain" onClick={onClose}>
          {closeText}
        </button>
      </div>
      {part ? (
        <>
          {backId && (
            <button type="button" className="part-link" onClick={onBack}>
              Back to {partById.get(backId).name}
            </button>
          )}
          <div>
            <h2 ref={title} tabIndex={-1}>
              {part.name}
            </h2>
            <p>
              {sideIn(part, regions) && `${sideIn(part, regions)} side. `}
              {part.group}
            </p>
            {TWIG_LAYERS.includes(part.layer) && TWIG_REGIONS.includes(part.region) && <p className="small-print">{TWIG_NOTE}</p>}
          </div>
          <div className="panel-tools">
            {onRelated && (
              <button type="button" className={`button ${related ? 'button-main' : ''}`} onClick={() => onRelated(!related)}>
                {related ? 'Stop showing related' : 'Show related'}
              </button>
            )}
            <SaveButton target={{ on: 'part', ref: part.id }} what={part.name} />
          </div>
          <Heads part={part} onPick={onStep} />
          {related && <Related id={part.id} onLink={onLink} />}
          <Suspense fallback={<p>Loading notes…</p>}>
            <Notes id={part.id} section={section} onLink={onLink} />
          </Suspense>
          <SaveSelection panel={panel} target={{ on: 'part', ref: part.id }} />
        </>
      ) : (
        <p>Tap any part to read its notes.</p>
      )}
    </aside>
  )
}
