import { layersOf } from '../data/parts.js'
import { TWIG_LAYERS, TWIG_NOTE, TWIG_REGIONS } from '../data/twigs.js'

const NEXT = { shown: 'faded', faded: 'hidden', hidden: 'shown' }
const LABEL = { shown: 'Shown', faded: 'Faded', hidden: 'Hidden' }

export default function LayerBar({ regions, states, onChange, twigs, onTwigs }) {
  const layers = layersOf(regions)
  const withTwigs = regions.some((r) => TWIG_REGIONS.includes(r)) && layers.some((l) => TWIG_LAYERS.includes(l.id))
  const seen = withTwigs && twigs && TWIG_LAYERS.some((id) => states[id] !== 'hidden')
  return (
    <div className="layers" role="group" aria-label="Layers. Press to show, fade or hide.">
      {layers.map((l) => (
        <button
          key={l.id}
          type="button"
          className={`layer layer-${states[l.id]}`}
          onClick={() => onChange(l.id, NEXT[states[l.id]])}
        >
          <span className="layer-dot" style={{ '--dot': l.color }} aria-hidden="true" />
          {l.name}
          <span className="layer-state">{LABEL[states[l.id]]}</span>
        </button>
      ))}
      {withTwigs && <button type="button" className={`layer layer-${twigs ? 'shown' : 'hidden'}`} onClick={() => onTwigs(!twigs)}>
        <svg className="layer-twig" viewBox="0 0 14 14" aria-hidden="true">
          <path d="M7 14V8M7 10 2 5V1M7 8l5-4V1M7 8V2" />
        </svg>
        Small branches
        <span className="layer-state">{twigs ? 'Shown' : 'Hidden'}</span>
      </button>}
      {seen && <p className="layers-note">{TWIG_NOTE}</p>}
    </div>
  )
}
