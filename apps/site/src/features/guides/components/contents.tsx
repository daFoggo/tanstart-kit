import type { Heading } from "../types"
import { GuideLink } from "./guide-link"

export function Contents({
  name,
  contents,
}: {
  name: string
  contents: Heading[]
}) {
  return (
    <ul lang="en" className="flex flex-col gap-2 text-sm">
      {contents.map(({ id, title, isInner }) => (
        <li key={id} className={isInner ? "ps-4" : undefined}>
          <GuideLink
            name={name}
            hash={id}
            className="block wrap-break-word text-muted-foreground hover:text-foreground"
          >
            {title}
          </GuideLink>
        </li>
      ))}
    </ul>
  )
}
