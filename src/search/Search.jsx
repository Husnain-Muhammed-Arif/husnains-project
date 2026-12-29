import { useRef } from 'react'
import { partItem } from './everything.js'
import { find, sideAsked } from './find.js'
import SearchWindow from './SearchWindow.jsx'

// Next to the model: only parts.
function search(text) {
  const { results, close } = find(text)
  let message = 'Try a name, a short name like ECRL, or a word like carpal tunnel.'
  if (text.trim()) {
    if (!results.length) message = 'No part found. Check the spelling, or type only the first letters.'
    else if (close) message = 'No exact match. Did you mean one of these?'
    else message = results.length === 1 ? '1 part found' : `${results.length} parts found`
  }
  return { groups: results.length ? [{ items: results.map((r) => ({ ...partItem(r), side: sideAsked(text) })) }] : [], message }
}

export default function Search({ onPick }) {
  const box = useRef(null)
  return (
    <>
      <button type="button" className="button" onClick={() => box.current.open()}>
        Search
      </button>
      <SearchWindow ref={box} label="Search for a part" search={search} onPick={(item) => onPick(item.ref, item.side)} />
    </>
  )
}
