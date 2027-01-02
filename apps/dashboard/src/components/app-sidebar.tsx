import type { Icon } from "@tabler/icons-react"
import { Link, useMatchRoute } from "@tanstack/react-router"
import {
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@workspace/ui/components/sidebar"
import { ResponsiveSidebar } from "@workspace/ui/custom/responsive-sidebar"
import type { ComponentProps, ReactNode } from "react"

import { LanguageSwitch } from "@/components/language-switch"
import { ThemeSwitch } from "@/components/theme-switch"
import { env } from "@/env"
import { menuFor } from "@/lib/menu"
import { m } from "@/paraglide/messages"

function Entry({
  link,
  title,
  Icon,
}: {
  link: Pick<ComponentProps<typeof Link>, "to" | "activeOptions">
  title: string
  Icon: Icon
}) {
  const { setOpenMobile } = useSidebar()
  const matchRoute = useMatchRoute()

  return (
    <SidebarMenuItem>
      <SidebarMenuButton
        tooltip={title}
        isActive={
          matchRoute({ to: link.to, fuzzy: !link.activeOptions?.exact }) !==
          false
        }
        render={<Link {...link} />}
        onClick={() => {
          setOpenMobile(false)
        }}
      >
        <Icon aria-hidden="true" />
        <span>{title}</span>
      </SidebarMenuButton>
    </SidebarMenuItem>
  )
}

export function AppSidebar({
  roles,
  children,
}: {
  roles: string[]
  children: ReactNode
}) {
  return (
    <ResponsiveSidebar
      collapsible="icon"
      label={m.nav_label()}
      closeLabel={m.nav_toggle()}
    >
      <SidebarHeader>
        <span className="flex h-8 items-center truncate px-2 text-sm font-medium group-data-[collapsible=icon]:invisible">
          {env.VITE_APP_TITLE}
        </span>
      </SidebarHeader>
      <SidebarContent>
        <nav aria-label={m.nav_label()}>
          <SidebarGroup>
            <SidebarMenu>
              {menuFor(roles).map(({ link, title, Icon }) => (
                <Entry key={link.to} link={link} title={title()} Icon={Icon} />
              ))}
            </SidebarMenu>
          </SidebarGroup>
        </nav>
      </SidebarContent>
      <SidebarFooter>
        <div className="flex flex-wrap justify-between gap-2 group-data-[collapsible=icon]:hidden">
          <LanguageSwitch />
          <ThemeSwitch />
        </div>
        {children}
      </SidebarFooter>
    </ResponsiveSidebar>
  )
}
