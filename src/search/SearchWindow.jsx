import { useDeferredValue, useEffect, useImperativeHandle, useRef, useState } from 'react'
import './search.css'

const FIRST = 5 // of each group, when there is more than one

// Keeps the window above the keyboard of a phone, which covers the bottom of the page.
function aboveKeyboard(dialog) {
  const seen = window.visualViewport
  if (!seen) return
  const place = () => {
    dialog.style.setProperty('--keyboard', `${Math.max(0, window.innerHeight - seen.height - seen.offsetTop)}px`)
    dialog.style.setProperty('--seen', `${seen.height}px`)
  }
  place()
  seen.addEventListener('resize', place)
  seen.addEventListener('scroll', place)
  dialog.addEventListener('close', () => {
    seen.removeEventListener('resize', place)
    seen.removeEventListener('scroll', place)
  }, { once: true })
}

// The window with the text field and what it finds. ref: has open(button). With a button, the window grows out of it,
// with the text field where the button is and the results above it. search(text) returns { groups, message }.
// A group is { name, one, items }, an item { on, ref, name, detail, color }. Groups without a name have no title.
export default function SearchWindow({ ref, label, search, onPick }) {
  const dialog = useRef(null)
  const list = useRef(null)
  const [text, setText] = useState('')
  const [at, setAt] = useState(0)
  const [whole, setWhole] = useState([]) // the groups that are shown in full
  // The letters appear at once, and the results follow when a slow phone is ready.
  const asked = useDeferredValue(text)
  const { groups, message } = search(asked)

  const cut = groups.map((g) => {
    const all = groups.length === 1 || g.items.length <= FIRST + 1 || whole.includes(g.name)
    return { ...g, items: all ? g.items : [...g.items.slice(0, FIRST), { more: g.name, name: `Show all ${g.items.length}` }] }
  })
  const rows = cut.flatMap((g) => g.items)
  const now = Math.min(at, rows.length - 1)

  useEffect(() => {
    list.current?.querySelector('[aria-selected=true]')?.scrollIntoView({ block: 'nearest' })
  }, [now, asked])

  const type = (value) => {
    setText(value)
    setAt(0)
    setWhole([])
  }
  useImperativeHandle(ref, () => ({
    open(button) {
      type('')
      if (button) {
        const { left, bottom } = button.getBoundingClientRect()
        dialog.current.classList.add('search-corner')
        dialog.current.style.setProperty('--left', `${left}px`)
        dialog.current.style.setProperty('--bottom', `${window.innerHeight - bottom}px`)
        aboveKeyboard(dialog.current)
      }
      dialog.current.showModal()
    },
  }))
  const pick = (item) => {
    if (item.more) return setWhole([...whole, item.more])
    dialog.current.close()
    onPick(item)
  }
  const handleKey = (e) => {
    if (!rows.length) return
    if (e.key === 'ArrowDown') setAt((now + 1) % rows.length)
    else if (e.key === 'ArrowUp') setAt((now - 1 + rows.length) % rows.length)
    else if (e.key === 'Enter') {
      // Typed faster than the results came: then the list is still that of an earlier word.
      if (asked === text) pick(rows[now])
    } else return
    e.preventDefault()
  }

  let row = -1
  return (
    <dialog
      ref={dialog}
      className="credits search"
      aria-label={label}
      onClick={(e) => e.target === dialog.current && dialog.current.close()}
    >
      <div className="search-body">
        <div className="search-bar">
          <input
            type="text"
            className="search-input"
            placeholder={label}
            aria-label={label}
            role="combobox"
            aria-expanded={rows.length > 0}
            aria-controls="search-results"
            aria-activedescendant={rows.length ? `found-${now}` : undefined}
            autoComplete="off"
            autoCorrect="off"
            spellCheck={false}
            enterKeyHint="search"
            value={text}
            onChange={(e) => type(e.target.value)}
            onKeyDown={handleKey}
          />
          <button type="button" className="button" onClick={() => dialog.current.close()}>
            Close
          </button>
        </div>
        <p className="search-message" role="status">
          {message}
        </p>
        <div id="search-results" className="search-results" role="listbox" aria-label="Results" ref={list}>
          {cut.map((g) => (
            <div key={g.name ?? 'all'} role="group" aria-label={g.name}>
              {g.name && <h3 aria-hidden="true">{g.name}</h3>}
              {g.items.map((item) => {
                const i = ++row
                return (
                  <div
                    key={item.more ?? `${item.on} ${item.ref}`}
                    id={`found-${i}`}
                    role="option"
                    aria-selected={i === now}
                    className={item.more ? 'search-more' : undefined}
                    onClick={() => pick(item)}
                  >
                    {item.color && <span className="layer-dot" style={{ '--dot': item.color }} />}
                    <span>
                      {item.name}
                      {item.detail && <small>{item.detail}</small>}
                    </span>
                  </div>
                )
              })}
            </div>
          ))}
        </div>
      </div>
    </dialog>
  )
}
