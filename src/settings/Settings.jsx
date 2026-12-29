import { settings, useSettings } from './useSettings.js'

export default function Settings({ onHome }) {
  const { graphics } = useSettings()
  return (
    <section className="front" aria-label="Settings">
      <h2>Settings</h2>
      <p>
        <label>
          Graphics{' '}
          <select value={graphics} onChange={(e) => settings.set({ graphics: e.target.value, level: null })}>
            {['auto', 'high', 'medium', 'low'].map((g) => (
              <option key={g}>{g}</option>
            ))}
          </select>
        </label>
      </p>
      <button type="button" className="button" onClick={onHome}>
        Home
      </button>
    </section>
  )
}
