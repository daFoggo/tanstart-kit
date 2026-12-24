import {
  IconCalendar,
  IconFileText,
  IconSettings,
  IconUserPlus,
} from "@tabler/icons-react"
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from "@workspace/ui/components/command"
import { toast } from "@workspace/ui/components/toast"

import { m } from "@/paraglide/messages"

const run = (title: string) => () => {
  toast.add({ title: m.board_command_ran({ title }) })
}

export function CommandMenu() {
  return (
    <section className="overflow-hidden rounded-xl border">
      <h2 className="sr-only">{m.board_command_title()}</h2>
      <Command label={m.board_command_title()}>
        <CommandInput placeholder={m.board_command_search()} />
        <CommandList>
          <CommandEmpty>{m.board_command_empty()}</CommandEmpty>
          <CommandGroup heading={m.board_command_create()}>
            <CommandItem onSelect={run(m.board_command_document())}>
              <IconFileText />
              {m.board_command_document()}
            </CommandItem>
            <CommandItem onSelect={run(m.board_command_event())}>
              <IconCalendar />
              {m.board_command_event()}
            </CommandItem>
          </CommandGroup>
          <CommandSeparator />
          <CommandGroup heading={m.board_command_manage()}>
            <CommandItem onSelect={run(m.board_command_invite())}>
              <IconUserPlus />
              {m.board_command_invite()}
            </CommandItem>
            <CommandItem onSelect={run(m.board_command_settings())}>
              <IconSettings />
              {m.board_command_settings()}
            </CommandItem>
          </CommandGroup>
        </CommandList>
      </Command>
    </section>
  )
}
