import { useNavigate } from "@tanstack/react-router"
import {
  Command,
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@workspace/ui/components/command"
import { useState } from "react"
import { guides } from "virtual:guides"

import { m } from "@/paraglide/messages"
import { findParts } from "../find-parts"
import { guideParams } from "../guide-path"
import { inOrder } from "../groups"
import type { Part } from "../types"

const pages = inOrder.flatMap((name) =>
  guides.filter((guide) => guide.name === name)
)

export function SearchDialog({
  parts,
  open,
  onOpenChange,
}: {
  parts: Part[]
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  const navigate = useNavigate()
  const [asked, setAsked] = useState("")
  const isAsking = asked.trim() !== ""
  const found = findParts(parts, asked)
  const openPart = (name: string, id = "") => {
    onOpenChange(false)
    void navigate({
      to: "/docs/{-$name}",
      params: guideParams(name),
      hash: id,
    })
  }

  return (
    <CommandDialog
      open={open}
      onOpenChange={onOpenChange}
      title={m.search_label()}
      description={m.search_hint()}
      className="sm:max-w-lg"
    >
      <Command shouldFilter={false} label={m.search_label()}>
        <CommandInput
          value={asked}
          onValueChange={setAsked}
          placeholder={m.search_hint()}
        />
        <CommandList label={m.search_results()}>
          <CommandEmpty>{m.search_none({ asked })}</CommandEmpty>
          {isAsking ? (
            <CommandGroup>
              {found.map(({ name, guide, id, title, text }) => (
                <CommandItem
                  key={`${name}#${id}`}
                  value={`${name}#${id}`}
                  lang="en"
                  onSelect={() => {
                    openPart(name, id)
                  }}
                >
                  <div className="flex min-w-0 flex-col">
                    <span className="truncate font-medium">{title}</span>
                    <span className="truncate text-xs text-muted-foreground">
                      {id ? `${guide}: ${text}` : text}
                    </span>
                  </div>
                </CommandItem>
              ))}
            </CommandGroup>
          ) : (
            <CommandGroup heading={m.guides_label()}>
              {pages.map(({ name, title }) => (
                <CommandItem
                  key={name}
                  value={name}
                  lang="en"
                  onSelect={() => {
                    openPart(name)
                  }}
                >
                  {title}
                </CommandItem>
              ))}
            </CommandGroup>
          )}
        </CommandList>
      </Command>
      <output className="sr-only">
        {isAsking && m.search_count({ count: found.length })}
      </output>
    </CommandDialog>
  )
}
