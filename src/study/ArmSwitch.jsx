import './armswitch.css'

// For an injury or topic of the arm: the same on the other side. arm: left or right.
// It stands in the panel, so on a phone it never covers the model.
export default function ArmSwitch({ arm, onArm }) {
  return (
    <div className="arm-switch" role="group" aria-label="Which arm">
      {['left', 'right'].map((side) => (
        <button key={side} type="button" aria-label={side === 'left' ? 'Left arm' : 'Right arm'} aria-pressed={arm === side} onClick={() => onArm(side)}>
          {side === 'left' ? 'Left' : 'Right'}
        </button>
      ))}
    </div>
  )
}
