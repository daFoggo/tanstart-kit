import { expect, test } from "@playwright/test"
import type { Page } from "@playwright/test"

import { broken } from "./helpers/broken"
import { originOf } from "./helpers/ports"
import { readLog } from "./helpers/server-log"
import { accountMenu, signIn, signOut } from "./helpers/sign-in"

const backend = `${originOf("backend")}/api/v1`

test("the backend gets the id that the browser sees", async ({
  page,
  request,
}) => {
  const seen = async (id: string | undefined) => {
    expect(id).toBeTruthy()
    return (await request.get(`${backend}/requests/${id}`)).status()
  }
  await page.goto("/login?redirect=/dashboard/probe")
  const signedIn = page.waitForResponse(
    (response) => response.request().method() === "POST"
  )
  await signIn(page, "an")
  expect(await seen((await signedIn).headers()["x-request-id"])).toBe(200)
  await expect(page).toHaveURL("/dashboard/probe")

  await page.setExtraHTTPHeaders({ "X-Request-Id": "forged" })
  const response = await page.goto("/dashboard/probe")
  expect(await seen(response?.headers()["x-request-id"])).toBe(200)
  expect(await seen("forged")).toBe(404)
})

const readBroken = () => readLog(".output/broken/error.log")
const loggedIds = async () => (await readBroken()).map((line) => line.requestId)

test("a guest who guesses sign-in addresses writes one line at most", async ({
  request,
}) => {
  const ask = async (path: string, Cookie = "") => {
    const response = await request.get(broken + path, {
      headers: { Cookie },
      maxRedirects: 0,
    })
    return response.headers()["x-request-id"]
  }
  const rejected = [
    await ask("/auth/start?provider=nope"),
    await ask("/auth/start?provider=password"),
  ]
  await ask("/auth/callback?code=x&state=y")
  await ask("/auth/callback?code=x&state=z")
  const crashed = await ask("/", "fail=loader")
  await expect.poll(loggedIds).toContain(crashed)
  expect(rejected).not.toContain(undefined)
  expect((await loggedIds()).filter((id) => rejected.includes(id))).toEqual([])
  const hints = (await readBroken()).filter(({ message }) =>
    message?.includes("check APP_URL and SESSION_SECRET")
  )
  expect(hints).toMatchObject([{ kind: "route", path: "/auth/callback" }])
})

async function nextReport(page: Page, act: () => Promise<unknown>) {
  const answer = page.waitForResponse("**/api/browser-errors")
  await act()
  const response = await answer
  expect(response.status()).toBe(204)
  const body: unknown = response.request().postDataJSON()
  return body
}

test("reports errors that nobody caught", async ({ page }) => {
  await page.goto("/login?secret=1")
  await expect(page.locator("html")).toBeVisible()
  const thrown = await nextReport(page, () =>
    page.evaluate(() => {
      setTimeout(() => {
        throw new TypeError("thrown")
      })
    })
  )
  expect(thrown).toMatchObject({ name: "TypeError", message: "thrown" })
  expect(thrown).toHaveProperty("path", "/login")
  const rejected = await nextReport(page, () =>
    page.evaluate(() => {
      void Promise.reject(new Error("rejected"))
    })
  )
  expect(rejected).toMatchObject({ message: "rejected" })
})

for (const app of ["", "/dashboard"]) {
  test(`${app}/api/browser-errors answers a report without a length`, async ({
    baseURL,
  }) => {
    const report = { name: "TypeError", message: "", stack: "", path: "/" }
    const send = async (size: number) => {
      const text = JSON.stringify(report).padEnd(size)
      const init = {
        method: "POST",
        headers: { "Sec-Fetch-Site": "same-origin" },
        body: new Blob([text]).stream(),
        duplex: "half",
      }
      const url = `${baseURL}${app}/api/browser-errors`
      // why: a refusal can close the connection while the rest is still sent, https://www.rfc-editor.org/rfc/rfc9110#section-15.5.14
      return fetch(url, init).then(
        ({ status }) => status,
        () => "closed"
      )
    }
    expect(await send(0)).toBe(204)
    expect([413, "closed"]).toContain(await send(900_000))
  })
}

test("reports an error that the error page caught, not one of the backend", async ({
  page,
}) => {
  const reports: unknown[] = []
  page.on("request", (request) => {
    if (request.url().endsWith("/api/browser-errors")) {
      reports.push(request.postDataJSON())
    }
  })
  await page.goto("/login?redirect=/dashboard/probe")
  await signIn(page, "down")
  const again = page.getByRole("link", { name: "Try again" })
  await expect(accountMenu(page)).toBeEnabled()
  const answer = page.waitForResponse("**/_serverFn/**")
  await again.click()
  await answer
  await expect(again).toBeVisible()
  expect(reports).toEqual([])

  await signOut(page)
  await expect(page.getByLabel("Email")).toBeVisible()
  await page.goto("/login?redirect=/dashboard/probe")
  await signIn(page, "an")
  const sort = page.getByRole("link", { name: "Next" })
  await expect(accountMenu(page)).toBeEnabled()
  await page.route("**/_serverFn/**", (route) => route.abort())
  await nextReport(page, () => sort.click())
  expect(reports).toMatchObject([
    { name: "ConnectionError", path: "/dashboard/probe" },
  ])
})

test("reports an error that a reload in the background causes", async ({
  page,
}) => {
  await page.goto("/login?redirect=/dashboard/probe")
  await signIn(page, "an")
  await expect(accountMenu(page)).toBeEnabled()
  const loaded = page.waitForRequest("**/_serverFn/**")
  await page.getByRole("link", { name: "Next" }).click()
  const { pathname } = new URL((await loaded).url())
  await expect(page).toHaveURL(/page=2/)

  await page.clock.setFixedTime(Date.now() + 60_000)
  await page.route(`**${pathname}*`, (route) => route.abort())
  expect(await nextReport(page, () => page.goBack())).toMatchObject({
    name: "ConnectionError",
    path: "/dashboard/probe",
  })
})
