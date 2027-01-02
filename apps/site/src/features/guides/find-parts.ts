import type { Part } from "./types"

const BEFORE = 40
const LENGTH = 120

function excerpt(text: string, terms: string[]) {
  const places = terms
    .map((term) => text.toLowerCase().indexOf(term))
    .filter((place) => place >= 0)
  const near = Math.max(0, Math.min(...places, text.length) - BEFORE)
  const start =
    places.length === 0 || near === 0 ? 0 : text.indexOf(" ", near) + 1
  const end = start + LENGTH
  return `${start > 0 ? "… " : ""}${text.slice(start, end)}${end < text.length ? "…" : ""}`
}

export function findParts(parts: Part[], asked: string) {
  const terms = asked.toLowerCase().split(/\s+/).filter(Boolean)
  if (terms.length === 0) return []
  return parts
    .flatMap((part) => {
      const title = part.title.toLowerCase()
      const text = `${title} ${part.guide} ${part.text}`.toLowerCase()
      if (!terms.every((term) => text.includes(term))) return []
      const inTitle = terms.filter((term) => title.includes(term)).length
      return [{ ...part, text: excerpt(part.text, terms), inTitle }]
    })
    .toSorted((a, b) => b.inTitle - a.inTitle)
    .slice(0, 20)
}
