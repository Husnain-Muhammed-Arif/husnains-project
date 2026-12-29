import { useEffect } from 'react'

// Saving is a part of the full app, not of this copy.
export const SaveButton = () => null
export const SaveSelection = () => null

export const SavableTitle = ({ target, children }) => <h3 data-section={target.section}>{children}</h3>

export function ScrollTo({ section }) {
  useEffect(() => {
    if (section) document.querySelector(`[data-section="${CSS.escape(section)}"]`)?.scrollIntoView()
  }, [section])
  return null
}
