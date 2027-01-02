import { Link, useMatchRoute } from "@tanstack/react-router"

import { NavGroup, navLink } from "@/components/nav-group"
import { m } from "@/paraglide/messages"
import { examples } from "../examples"

export function ExampleGroup({ onOpen }: { onOpen?: () => void }) {
  const matchRoute = useMatchRoute()

  return (
    <NavGroup label={m.examples_label()}>
      {Object.entries(examples).map(([name, { link, title }]) => (
        <li key={name}>
          <Link
            {...link}
            onClick={onOpen}
            className={navLink(
              matchRoute({ to: link.to, fuzzy: true }) !== false
            )}
          >
            {title()}
          </Link>
        </li>
      ))}
    </NavGroup>
  )
}
