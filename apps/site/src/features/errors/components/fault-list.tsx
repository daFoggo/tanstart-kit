import { IconChevronRight } from "@tabler/icons-react"
import { Link } from "@tanstack/react-router"

import { m } from "@/paraglide/messages"
import type { Fault } from "../schemas"

const faults: { fault: Fault; title: () => string; text: () => string }[] = [
  { fault: "missing", title: m.errors_missing, text: m.errors_missing_text },
  {
    fault: "no-access",
    title: m.errors_forbidden,
    text: m.errors_forbidden_text,
  },
  { fault: "down", title: m.errors_down, text: m.errors_down_text },
  { fault: "busy", title: m.errors_busy, text: m.errors_busy_text },
]

export function FaultList() {
  return (
    <ul className="flex flex-col divide-y overflow-hidden rounded-lg border">
      {faults.map(({ fault, title, text }) => (
        <li key={fault}>
          <Link
            to="/examples/errors/$fault"
            params={{ fault }}
            className="flex items-center gap-4 px-4 py-3 outline-none hover:bg-muted/50 focus-visible:bg-muted/50 focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:ring-inset"
          >
            <span className="flex min-w-0 flex-1 flex-col gap-0.5">
              <span className="font-medium">{title()}</span>
              <span className="text-sm text-pretty text-muted-foreground">
                {text()}
              </span>
            </span>
            <IconChevronRight
              aria-hidden="true"
              className="size-4 shrink-0 text-muted-foreground"
            />
          </Link>
        </li>
      ))}
    </ul>
  )
}
