import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { renderToStaticMarkup } from "react-dom/server"
import { expect, test, vi } from "vite-plus/test"

import { LoginPage } from "../components/login-page"
import { signInOptionsQuery } from "../queries"

vi.mock("../functions", () => ({}))

function render(names: string[]) {
  const client = new QueryClient()
  client.setQueryData(
    signInOptionsQuery.queryKey,
    names.map((name) => ({ id: name, kind: "password" as const, name }))
  )
  return renderToStaticMarkup(
    <QueryClientProvider client={client}>
      <LoginPage returnTo="/" failed={false} />
    </QueryClientProvider>
  )
}

const buttons = (names: string[]) =>
  [...render(names).matchAll(/<button[^>]*>([^<]*)/g)].map(([, text]) => text)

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
