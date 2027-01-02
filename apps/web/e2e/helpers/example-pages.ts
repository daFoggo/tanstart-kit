import { existsSync } from "node:fs"

const routes = "../dashboard/src/routes/_authed"

export const examplePages = (
  [
    ["projects", "/projects?page=2"],
    ["projects", "/projects?q=nothing"],
    ["users", "/users?page=2"],
    ["preferences", "/preferences"],
    ["account", "/account"],
  ] as const
)
  .filter(([name]) => existsSync(`${routes}/${name}.tsx`))
  .map(([, path]) => path)
