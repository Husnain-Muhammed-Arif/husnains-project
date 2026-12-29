import './viewtools.css'

// What one finger (or the left mouse button) does to the model. Two fingers always move and zoom.
// changed: the student has turned or moved it, so it can go back.
export default function ViewTools({ moving, onMoving, changed, onCentre }) {
  return (
    <div className="view-tools">
      <div className="view-switch" role="group" aria-label="What dragging does">
        <button type="button" aria-pressed={!moving} onClick={() => onMoving(false)}>
          Turn
        </button>
        <button type="button" aria-pressed={moving} onClick={() => onMoving(true)}>
          Move
        </button>
      </div>
      {changed && (
        <button type="button" className="view-centre" onClick={onCentre}>
          Center
        </button>
      )}
      {moving && <p>Drag to move. Two fingers always move and zoom.</p>}
    </div>
  )
}
