import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import {
  RouterContextProvider,
  createMemoryHistory,
  createRootRoute,
  createRouter,
} from "@tanstack/react-router"
import { renderToStaticMarkup } from "react-dom/server"
import { expect, test, vi } from "vite-plus/test"

import { LoginPage } from "../components/login-page"
import { signInOptionsQuery } from "../queries"

vi.mock("../functions", () => ({}))
vi.mock("@workspace/auth/functions", () => ({}))

function render(names: string[]) {
  const client = new QueryClient()
  client.setQueryData(
    signInOptionsQuery.queryKey,
    names.map((name) => ({ id: name, kind: "password" as const, name }))
  )
  const router = createRouter({
    routeTree: createRootRoute(),
    history: createMemoryHistory(),
  })
  return renderToStaticMarkup(
    <RouterContextProvider router={router}>
      <QueryClientProvider client={client}>
        <LoginPage returnTo="/" error={undefined} />
      </QueryClientProvider>
    </RouterContextProvider>
  )
}

const buttons = (names: string[]) =>
  [...render(names).matchAll(/<button[^>]* type="submit"[^>]*>([^<]*)/g)].map(
    ([, text]) => text
  )

test("a password sent without JavaScript stays out of the URL", () => {
  expect(render(["Staff"])).toMatch(/<form[^>]* method="post"/)
})

test("one password provider needs no name", () => {
  expect(buttons(["Staff"])).toEqual(["Sign in"])
})

test("two password providers have different buttons", () => {
  expect(buttons(["Staff", "Partners"])).toEqual([
    "Continue with Staff",
    "Continue with Partners",
  ])
})

test.each([
  ["in development", true],
  ["in production", false],
])("without a provider the page says so, %s", (_name, isDev) => {
  vi.stubEnv("DEV", isDev)
  const html = render([])
  expect(html).toContain('role="note"')
  expect(html).toContain("Sign-in is not set up yet.")
  expect(html.includes("docs/auth.md")).toBe(isDev)
  expect(html).not.toContain("<form")
  vi.unstubAllEnvs()
})
