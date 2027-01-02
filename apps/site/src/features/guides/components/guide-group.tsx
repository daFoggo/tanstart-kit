import { useMatch } from "@tanstack/react-router"
import { guides } from "virtual:guides"

import { NavGroup, navLink } from "@/components/nav-group"
import type { groups } from "../groups"
import { GuideLink } from "./guide-link"

const titles = new Map(guides.map(({ name, title }) => [name, title]))

export function GuideGroup({
  label,
  names,
  onOpen,
}: (typeof groups)[number] & { onOpen?: () => void }) {
  const match = useMatch({ from: "/docs/{-$name}", shouldThrow: false })
  const current = match && (match.params.name ?? "README")

  return (
    <NavGroup label={label()}>
      {names.map((name) => (
        <li key={name}>
          <GuideLink
            name={name}
            lang="en"
            onClick={onOpen}
            className={navLink(name === current)}
          >
            {titles.get(name)}
          </GuideLink>
        </li>
      ))}
    </NavGroup>
  )
}
