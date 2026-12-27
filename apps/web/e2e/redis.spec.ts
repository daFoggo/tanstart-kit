import { expect, test } from "@playwright/test"
import type { APIRequestContext, Page } from "@playwright/test"

import { originOf } from "./helpers/ports"
import { signIn, signOut } from "./helpers/sign-in"

const servers = [originOf("web"), originOf("secondWeb")]

async function loadOnBoth(page: Page) {
  const once = servers.flatMap((server) => [
    `${server}/`,
    `${server}/dashboard/account`,
  ])
  const addresses = [...once, ...once, ...once, ...once]
  const responses = await Promise.all(
    addresses.map((address) => page.request.get(address))
  )
  expect(responses.map((response) => response.url())).toEqual(addresses)
  for (const response of responses) expect(response.status()).toBe(200)
}

test("two servers refresh once when Keycloak takes each token once", async ({
  page,
}) => {
  await page.goto("/dashboard/account")
  await page.getByRole("link", { name: "Continue with Keycloak" }).click()
  await page.locator("#username").fill("lan")
  await page.locator("#password").fill("password")
  await page.locator("[type=submit]").click()
  await expect(page.getByRole("main")).toContainText("Lan Keycloak")
  await loadOnBoth(page)
  await loadOnBoth(page)
  await loadOnBoth(page)
  await loadOnBoth(page)
})

test("a copied cookie stops working on every server after sign-out", async ({
  page,
  context,
}) => {
  await page.goto("/login?redirect=/dashboard/account")
  await signIn(page, "short")
  await expect(page).toHaveURL("/dashboard/account")
  await loadOnBoth(page)
  const copied = await context.cookies()

  await signOut(page)
  await expect(page).toHaveURL("/login")
  await context.addCookies(copied)
  for (const server of servers) {
    // oxlint-disable-next-line no-await-in-loop -- one server after the other
    const response = await page.request.get(`${server}/dashboard/account`)
    expect(new URL(response.url()).pathname).toBe("/login")
  }
})

async function loadBothApps(page: Page) {
  const paths = ["/", "/dashboard/account"]
  const responses = await Promise.all(
    [...paths, ...paths, ...paths].map((path) => page.request.get(path))
  )
  expect(responses.map((response) => new URL(response.url()).pathname)).toEqual(
    [...paths, ...paths, ...paths]
  )
}

test("both apps share each refresh in ten parallel rounds", async ({
  page,
}) => {
  await page.goto("/login?redirect=/dashboard/account")
  await signIn(page, "short")
  await expect(page).toHaveURL("/dashboard/account")
  for (let round = 0; round < 10; round += 1) {
    // oxlint-disable-next-line no-await-in-loop -- each round needs the one before
    await loadBothApps(page)
  }
})

for (const [app, from] of [
  ["web", "/"],
  ["the dashboard", "/dashboard/account"],
] as const) {
  test(`after sign-out on ${app} both apps refuse a copied cookie`, async ({
    page,
    context,
  }) => {
    await page.goto(`/login?redirect=${from}`)
    await signIn(page, "lan")
    await expect(page).toHaveURL(from)
    const copied = await context.cookies()
    if (from === "/") {
      await page.getByRole("button", { name: "Sign out" }).click()
    } else await signOut(page)
    await expect(page).toHaveURL("/login")

    await context.addCookies(copied)
    const answers = await Promise.all(
      ["/dashboard/projects", "/dashboard/account"].map((path) =>
        page.request.get(path)
      )
    )
    for (const answer of answers) {
      expect(new URL(answer.url()).pathname).toBe("/login")
    }
  })
}

function report(request: APIRequestContext, server: string | undefined) {
  return request.post(`${server}/api/browser-errors`, {
    headers: { "Sec-Fetch-Site": "same-origin" },
    data: { name: "Error", message: "limit", stack: "", path: "/" },
  })
}

test("two servers share the limit of browser errors", async ({ request }) => {
  test.setTimeout(150_000)
  await expect
    .poll(() => new Date().getSeconds(), { timeout: 65_000 })
    .toBeLessThan(5)
  const answers = await Promise.all(
    Array.from({ length: 100 }, (_, index) =>
      report(request, servers[index % 2])
    )
  )
  const accepted = answers.filter((answer) => answer.status() === 204)
  expect(accepted).toHaveLength(60)
})
