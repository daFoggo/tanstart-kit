import { IconX } from "@tabler/icons-react"
import { useNavigate } from "@tanstack/react-router"
import { Button } from "@workspace/ui/components/button"
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@workspace/ui/components/command"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogTitle,
} from "@workspace/ui/components/dialog"
import { useState } from "react"
import { guides } from "virtual:guides"

import { m } from "@/paraglide/messages"
import { findParts } from "../find-parts"
import { guideParams } from "../guide-path"
import { inOrder } from "../groups"
import { showPart } from "../show-part"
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
  const [isChosen, setChosen] = useState(false)
  const isAsking = asked.trim() !== ""
  const found = findParts(parts, asked)
  const change = (isOpen: boolean) => {
    setAsked("")
    setChosen(false)
    onOpenChange(isOpen)
  }
  const openPart = async (name: string, id = "") => {
    change(false)
    setChosen(true)
    await navigate({
      to: "/docs/{-$name}",
      params: guideParams(name),
      hash: id,
    })
    showPart(id)
  }

  return (
    <Dialog open={open} onOpenChange={change}>
      <DialogContent
        showCloseButton={false}
        finalFocus={!isChosen}
        className="top-1/4 translate-y-0 gap-0 p-0 sm:max-w-lg"
      >
        <DialogTitle className="sr-only">{m.search_label()}</DialogTitle>
        <Command shouldFilter={false} label={m.search_label()}>
          <div className="flex items-center *:first:flex-1">
            <CommandInput
              value={asked}
              onValueChange={setAsked}
              placeholder={m.search_hint()}
            />
            <DialogClose
              render={
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={m.search_close()}
                  className="hidden pointer-coarse:flex"
                />
              }
            >
              <IconX aria-hidden="true" />
            </DialogClose>
          </div>
          <CommandList label={m.search_results()}>
            <CommandEmpty>{m.search_none({ asked })}</CommandEmpty>
            {isAsking ? (
              <CommandGroup>
                {found.map(({ name, guide, id, title, text }) => (
                  <CommandItem
                    key={`${name}#${id}`}
                    value={`${name}#${id}`}
                    lang="en"
                    onSelect={() => void openPart(name, id)}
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
                    onSelect={() => void openPart(name)}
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
      </DialogContent>
    </Dialog>
  )
}
