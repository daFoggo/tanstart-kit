import { IconLayoutDashboard } from "@tabler/icons-react"
import type { Icon } from "@tabler/icons-react"
import { linkOptions } from "@tanstack/react-router"

import { m } from "@/paraglide/messages"

const pages: {
  link: Pick<Parameters<typeof linkOptions>[0], "to" | "activeOptions">
  title: () => string
  Icon: Icon
  role?: string
}[] = [
  {
    link: linkOptions({
      to: "/",
      activeOptions: { exact: true, includeSearch: false },
    }),
    title: m.home_title,
    Icon: IconLayoutDashboard,
  },
]

export const menuFor = (roles: string[]) =>
  pages.filter(({ role }) => !role || roles.includes(role))
