import {
  IconAdjustments,
  IconFolder,
  IconLayoutDashboard,
  IconUserCircle,
  IconUsers,
} from "@tabler/icons-react"
import { linkOptions } from "@tanstack/react-router"

import { m } from "@/paraglide/messages"

const pages = [
  {
    link: linkOptions({
      to: "/",
      activeOptions: { exact: true, includeSearch: false },
    }),
    title: m.home_title,
    Icon: IconLayoutDashboard,
  },
  {
    link: linkOptions({
      to: "/projects",
      activeOptions: { includeSearch: false },
    }),
    title: m.projects_title,
    Icon: IconFolder,
  },
  {
    link: linkOptions({ to: "/account" }),
    title: m.account_title,
    Icon: IconUserCircle,
  },
  {
    link: linkOptions({ to: "/preferences" }),
    title: m.preferences_title,
    Icon: IconAdjustments,
  },
  {
    link: linkOptions({
      to: "/users",
      activeOptions: { includeSearch: false },
    }),
    title: m.users_title,
    Icon: IconUsers,
    role: "admin",
  },
]

export const menuFor = (roles: string[]) =>
  pages.filter(({ role }) => !role || roles.includes(role))
