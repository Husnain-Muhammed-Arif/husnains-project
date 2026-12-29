import { placesText, sourcesOf } from '../data/notes/pages.js'

// The name of a book, or a link to a medical website.
export function Source({ name, url }) {
  if (!url) return name
  return (
    <a href={url} target="_blank" rel="noreferrer">
      {name}
    </a>
  )
}

// Where an injury or a case comes from. gap: said when no source describes it by itself.
export default function BookPages({ from, gap }) {
  const books = placesText(from.filter((place) => !place.startsWith('web ')))
  const sites = sourcesOf(from).filter((s) => s.url)
  return (
    <>
      {gap && <p className="caution">{gap}</p>}
      <p className="pages">
        {books}
        {sites.map((s) => (
          <span key={s.url}>
            {'. '}
            <Source {...s} />
          </span>
        ))}
      </p>
    </>
  )
}
