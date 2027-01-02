import { useMatch } from "@tanstack/react-router"
import {
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@workspace/ui/components/sidebar"
import { guides } from "virtual:guides"

import { m } from "@/paraglide/messages"
import { groups } from "../groups"
import { GuideLink } from "./guide-link"

const titles = new Map(guides.map(({ name, title }) => [name, title]))

export function GuideNav({ onOpen }: { onOpen?: () => void }) {
  const match = useMatch({ from: "/docs/{-$name}", shouldThrow: false })
  const current = match && (match.params.name ?? "README")

  return (
    <nav aria-label={m.guides_label()}>
      {groups.map(({ label, names }) => (
        <SidebarGroup key={names[0]}>
          <SidebarGroupLabel>{label()}</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu aria-label={label()}>
              {names.map((name) => (
                <SidebarMenuItem key={name}>
                  <SidebarMenuButton
                    isActive={name === current}
                    className="h-auto min-h-8"
                    render={<GuideLink name={name} lang="en" />}
                    onClick={onOpen}
                  >
                    {titles.get(name)}
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      ))}
    </nav>
  )
}
