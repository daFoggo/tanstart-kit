import {
  IconAdjustments,
  IconFolder,
  IconLayoutDashboard,
  IconUserCircle,
  IconUsers,
} from "@tabler/icons-react"
import type { Icon } from "@tabler/icons-react"
import { Link, linkOptions, useHydrated } from "@tanstack/react-router"
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarHeader,
  SidebarLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarNav,
  SidebarTitle,
  SidebarTrigger,
  useSidebar,
} from "@workspace/ui/components/sidebar"
import type { ReactElement, ReactNode } from "react"

import { LanguageSwitch } from "@/components/language-switch"
import { ThemeSwitch } from "@/components/theme-switch"
import { env } from "@/env"
import { m } from "@/paraglide/messages"

function Entry({
  link,
  title,
  Icon,
}: {
  link: ReactElement
  title: string
  Icon: Icon
}) {
  const { setOpenMobile } = useSidebar()

  return (
    <SidebarMenuItem>
      <SidebarMenuButton
        tooltip={title}
        render={link}
        onClick={() => {
          setOpenMobile(false)
        }}
      >
        <Icon aria-hidden="true" />
        <SidebarLabel>{title}</SidebarLabel>
      </SidebarMenuButton>
    </SidebarMenuItem>
  )
}

const home = linkOptions({
  to: "/",
  activeOptions: { exact: true, includeSearch: false },
})

export function AppSidebar({
  roles,
  children,
}: {
  roles: string[]
  children: ReactNode
}) {
  const hydrated = useHydrated()

  return (
    <Sidebar collapsible="icon" label={m.nav_label()}>
      <SidebarHeader>
        <div className="flex items-center">
          <SidebarTitle>{env.VITE_APP_TITLE}</SidebarTitle>
          <SidebarTrigger label={m.nav_toggle()} disabled={!hydrated} />
        </div>
      </SidebarHeader>
      <SidebarContent>
        <SidebarNav aria-label={m.nav_label()}>
          <SidebarGroup>
            <SidebarMenu>
              <Entry
                link={<Link {...home} />}
                title={m.home_title()}
                Icon={IconLayoutDashboard}
              />
              <Entry
                link={
                  <Link
                    to="/projects"
                    activeOptions={{ includeSearch: false }}
                  />
                }
                title={m.projects_title()}
                Icon={IconFolder}
              />
              <Entry
                link={<Link to="/account" />}
                title={m.account_title()}
                Icon={IconUserCircle}
              />
              <Entry
                link={<Link to="/preferences" />}
                title={m.preferences_title()}
                Icon={IconAdjustments}
              />
              {roles.includes("admin") && (
                <Entry
                  link={
                    <Link
                      to="/users"
                      activeOptions={{ includeSearch: false }}
                    />
                  }
                  title={m.users_title()}
                  Icon={IconUsers}
                />
              )}
            </SidebarMenu>
          </SidebarGroup>
        </SidebarNav>
      </SidebarContent>
      <SidebarFooter>
        <div className="flex flex-wrap-reverse justify-between gap-2 px-2 group-data-[collapsible=icon]:hidden">
          <LanguageSwitch />
          <ThemeSwitch />
        </div>
        {children}
      </SidebarFooter>
    </Sidebar>
  )
}
