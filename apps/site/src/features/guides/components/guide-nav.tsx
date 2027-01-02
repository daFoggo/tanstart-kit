import { useMatch } from "@tanstack/react-router"
import { buttonVariants } from "@workspace/ui/components/button"
import { cn } from "@workspace/ui/lib/utils"
import { guides } from "virtual:guides"

import { m } from "@/paraglide/messages"
import { groups } from "../groups"
import { GuideLink } from "./guide-link"

const titles = new Map(guides.map(({ name, title }) => [name, title]))

export function GuideNav({ onOpen }: { onOpen?: () => void }) {
  const match = useMatch({ from: "/docs/{-$name}", shouldThrow: false })
  const current = match && (match.params.name ?? "README")

  return (
    <nav aria-label={m.guides_label()} className="flex flex-col gap-6 p-2">
      {groups.map(({ label, names }) => (
        <div key={names[0]} className="flex flex-col gap-1">
          <p className="px-2 text-xs font-medium text-muted-foreground">
            {label()}
          </p>
          <ul aria-label={label()} className="flex flex-col gap-0.5">
            {names.map((name) => (
              <li key={name}>
                <GuideLink
                  name={name}
                  lang="en"
                  onClick={onOpen}
                  className={cn(
                    buttonVariants({ variant: "ghost" }),
                    "h-auto min-h-8 w-full justify-start px-2 py-1 whitespace-normal",
                    name === current
                      ? "bg-muted"
                      : "font-normal text-muted-foreground"
                  )}
                >
                  {titles.get(name)}
                </GuideLink>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </nav>
  )
}
