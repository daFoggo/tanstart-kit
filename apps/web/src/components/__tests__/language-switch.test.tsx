import {
  RouterContextProvider,
  createMemoryHistory,
  createRootRoute,
  createRouter,
} from "@tanstack/react-router"
import { renderToStaticMarkup } from "react-dom/server"
import { expect, test } from "vite-plus/test"
import { LanguageSwitch as SharedLanguageSwitch } from "@workspace/core/components/language-switch"

import { deLocalizeUrl, localizeUrl } from "@/paraglide/runtime"
import { LanguageSwitch } from "../language-switch"

function links(address: string, element = <LanguageSwitch />) {
  const router = createRouter({
    routeTree: createRootRoute(),
    history: createMemoryHistory({ initialEntries: [address] }),
    rewrite: {
      input: ({ url }) => deLocalizeUrl(url),
      output: ({ url }) => localizeUrl(url),
    },
  })
  const html = renderToStaticMarkup(
    <RouterContextProvider router={router}>{element}</RouterContextProvider>
  )
  return [...html.matchAll(/ href="([^"]*)"/g)].map(([, href]) => href)
}

test.each([
  [
    "/login?redirect=/dashboard/projects",
    "/login?redirect=%2Fdashboard%2Fprojects",
  ],
  ["/login?redirect=a%20b", "/login?redirect=a+b"],
  ["/login#content", "/login"],
])("%s gives the links that the server draws", (browser, server) => {
  expect(links(browser)).toEqual([server, `/vi${server}`])
  expect(links(server)).toEqual(links(browser))
})

test("one language needs no switch", () => {
  const alone = (
    <SharedLanguageSwitch
      label="Language"
      locales={["en"]}
      current="en"
      localize={(href) => href}
    />
  )
  expect(links("/login", alone)).toEqual([])
})
