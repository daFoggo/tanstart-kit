import { linkOptions } from "@tanstack/react-router"

import { m } from "@/paraglide/messages"

export const examples = {
  projects: {
    link: linkOptions({
      to: "/examples/projects",
      activeOptions: { includeSearch: false },
    }),
    title: m.projects_title,
    text: () => m.examples_projects({ count: 20 }),
    guides: ["tables", "data", "forms"],
  },
  users: {
    link: linkOptions({
      to: "/examples/users",
      activeOptions: { includeSearch: false },
    }),
    title: m.users_title,
    text: m.examples_users,
    guides: ["auth", "tables"],
  },
  account: {
    link: linkOptions({ to: "/examples/account" }),
    title: m.account_title,
    text: m.examples_account,
    guides: ["auth", "data"],
  },
  preferences: {
    link: linkOptions({ to: "/examples/preferences" }),
    title: m.preferences_title,
    text: m.examples_preferences,
    guides: ["forms", "add-a-feature"],
  },
  "sign-in": {
    link: linkOptions({ to: "/examples/sign-in" }),
    title: m.login_title,
    text: m.examples_sign_in,
    guides: ["auth", "forms"],
  },
  errors: {
    link: linkOptions({ to: "/examples/errors" }),
    title: m.examples_errors_title,
    text: m.examples_errors,
    guides: ["data", "forms"],
  },
}
