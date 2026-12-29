import Credits from '../Credits.jsx'
import { APP_NAME } from '../config.js'
import { KINDS, kindById, ofKind } from '../data/organs.js'
import { GROUPS } from '../data/regions.js'
import { EXAM_KINDS } from '../exam/kinds.js'
import './home.css'

// Plain menus, in the place of the home screen of the full app, which is not part of this copy.
function Menu({ open, title, items, onPick, onHome, children }) {
  return (
    <section className="front" inert={!open} aria-label={title}>
      <h2>{title}</h2>
      <div className="plain-list">
        {items.map(({ id, name }) => (
          <button key={id} type="button" className="button" onClick={() => onPick(id)}>
            {name}
          </button>
        ))}
        {onHome && (
          <button type="button" className="button" onClick={onHome}>
            Home
          </button>
        )}
      </div>
      {children}
    </section>
  )
}

const SCREENS = [
  { id: 'regions', name: 'Study' },
  { id: 'isolate', name: 'Isolate mode' },
  { id: 'exam-kinds', name: 'Exam mode' },
  { id: 'cases', name: 'Cases mode' },
  { id: 'injury', name: 'Injury mode' },
  { id: 'settings', name: 'Settings' },
]
export const Home = ({ open, onOpen }) => (
  <Menu open={open} title={APP_NAME} items={SCREENS} onPick={onOpen}>
    <Credits />
  </Menu>
)

const PLACES = GROUPS.flatMap((g) => [
  ...g.regions.filter((r) => r.ready).map((r) => ({ id: r.id, name: r.side ? `${r.side} ${r.name.toLowerCase()}` : r.name, ids: [r.id] })),
  ...(g.ready ? [{ id: g.whole, name: g.whole, ids: g.regions.map((r) => r.id) }] : []),
])
export const Regions = ({ onPick, ...rest }) => <Menu title="Choose a region" items={PLACES} onPick={(id) => onPick(PLACES.find((p) => p.id === id).ids)} {...rest} />

const PLAYED_ALONE = EXAM_KINDS.filter((k) => k.asks !== 'players')
export const ExamKinds = (props) => <Menu title="Choose an exam" items={PLAYED_ALONE} {...props} />
export const IsolateKinds = (props) => <Menu title="Isolate mode" items={KINDS.filter((k) => ofKind(k.id).length)} {...props} />
export const IsolateList = ({ open, kind, onPick, onHome }) => <Menu open={open} title={kindById.get(kind).name} items={ofKind(kind)} onPick={onPick} onHome={onHome} />
