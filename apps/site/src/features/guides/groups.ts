import { m } from "@/paraglide/messages"

export const groups = [
  {
    label: () => m.guides_start(),
    names: ["README", "start-a-project", "project-structure", "apps"],
  },
  {
    label: () => m.guides_build(),
    names: ["add-a-feature", "data", "forms", "tables", "ui"],
  },
  {
    label: () => m.guides_integrations(),
    names: ["auth", "redis", "language-and-search"],
  },
  {
    label: () => m.guides_operate(),
    names: ["testing", "operations", "standards"],
  },
]

export const inOrder = groups.flatMap(({ names }) => names)
