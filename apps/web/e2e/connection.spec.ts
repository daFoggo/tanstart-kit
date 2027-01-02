import { expect, test } from "@playwright/test"
import type { Page } from "@playwright/test"

import { holdRequests } from "./helpers/hold-requests"
import { openAs, signIn, vietnamese } from "./helpers/sign-in"

const texts = [
  {
    path: "",
    labels: undefined,
    next: "Next",
    offline: "Could not reach the service",
    unavailable: "The service is unavailable",
    retry: "Try again",
    name: "Name",
    create: "Add",
    notSent: "Not sent. Check your internet connection, then try again.",
  },
  {
    path: "/vi",
    labels: vietnamese,
    next: "Next",
    offline: "Không kết nối được với dịch vụ",
    unavailable: "Dịch vụ tạm thời không hoạt động",
    retry: "Thử lại",
    name: "Name",
    create: "Add",
    notSent: "Chưa gửi được. Hãy kiểm tra kết nối mạng rồi thử lại.",
  },
]

async function openProbe(
  page: Page,
  { path, labels, create }: (typeof texts)[0]
) {
  await page.goto(`/dashboard${path}/probe`)
  await signIn(page, `line-${Date.now()}`, "password", labels)
  await expect(page).toHaveURL(`/dashboard${path}/probe`)
  await expect(page.getByRole("button", { name: create })).toBeEnabled()
}

for (const text of texts) {
  const language = text.path || "/"

  test(`${language}: a click without a connection says so`, async ({
    page,
    context,
  }) => {
    await openProbe(page, text)
    await context.setOffline(true)
    await page.getByRole("link", { name: text.next }).click()
    const heading = page.getByRole("heading", { level: 1 })
    await expect(heading).toHaveText(text.offline)
    await expect(heading).toBeFocused()
    await expect(page).toHaveTitle(text.offline)

    await page.getByRole("link", { name: text.retry }).click()
    await expect(heading).toBeFocused()

    await context.setOffline(false)
    await page.getByRole("link", { name: text.retry }).click()
    await expect(page.getByRole("table", { name: "Items" })).toBeVisible()
  })

  test(`${language}: a form without a connection sends nothing, also later`, async ({
    page,
    context,
  }) => {
    await openProbe(page, text)
    await context.setOffline(true)
    const field = page.getByRole("textbox", { name: text.name })
    const create = page.getByRole("button", { name: text.create })
    await field.fill("Never sent")
    await create.click()
    await expect(page.getByRole("main").getByRole("alert")).toHaveText(
      text.notSent
    )
    await expect(field).toHaveValue("Never sent")
    await expect(create).toBeEnabled()

    await context.setOffline(false)
    await page.getByRole("link", { name: text.next }).click()
    await expect(page).toHaveURL(/page=2/)
    await page.goto(`/dashboard${text.path}/probe?q=never`)
    await expect(page.getByText("“never”")).toBeVisible()
  })

  for (const [status, contentType, body] of [
    [502, "text/html", "<h1>secret of nginx</h1>"],
    [502, "application/json", '{"message":"secret of nginx"}'],
    [200, "text/html", "<h1>secret of the wifi</h1>"],
  ] as const) {
    test(`${language}: a foreign ${status} as ${contentType} is an outage`, async ({
      page,
    }) => {
      await openProbe(page, text)
      await page.route("**/_serverFn/**", (route) =>
        route.fulfill({ status, contentType, body })
      )
      const report = page.waitForRequest("**/api/browser-errors")
      await page.getByRole("link", { name: text.next }).click()
      const heading = page.getByRole("heading", { level: 1 })
      await expect(heading).toHaveText(text.unavailable)
      expect(await page.content()).not.toContain("secret of")
      const sent = (await report).postData() ?? ""
      expect(JSON.parse(sent)).toMatchObject({
        name: "ConnectionError",
        message: "Request failed: 502",
      })
      expect(sent).not.toContain("secret of")
    })
  }
}

test("the pages of the menu open without a connection", async ({
  page,
  context,
}) => {
  await page.goto("/dashboard/probe-form")
  await signIn(page, "lan")
  const heading = page.getByRole("heading", { level: 1 })
  await expect(heading).toHaveText("Probe form")
  await page.waitForLoadState("networkidle")
  await context.setOffline(true)
  const menu = page.getByRole("navigation", { name: "Main menu" })
  await menu.getByRole("link", { name: "Probe static" }).click()
  await expect(heading).toHaveText("Probe static")
  await menu.getByRole("link", { name: "Probe", exact: true }).click()
  await expect(heading).toHaveText("Could not reach the service")
})

test("only the pages in the menu of this person load ahead", async ({
  page,
}) => {
  const loaded: string[] = []
  page.on("request", (request) => {
    const file =
      /\/assets\/([\w.]+(?:-(?:form|static|admin))?)-[^/]*\.js$/.exec(
        request.url()
      )?.[1]
    if (file) loaded.push(file)
  })
  await page.goto("/dashboard/probe-form")
  await signIn(page, "lan")
  await expect.poll(() => loaded).toContain("_authed.probe")
  await page.waitForLoadState("networkidle")
  expect(loaded).toContain("_authed.probe-static")
  expect(loaded).not.toContain("_authed.probe-admin")
})

for (const reducedMotion of ["no-preference", "reduce"] as const) {
  test(`a slow page shows a bar at the top, motion: ${reducedMotion}`, async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion })
    await openAs(page, "lan", "/dashboard/probe-form")
    const release = await holdRequests(page, "**/_serverFn/**")
    await page.getByRole("link", { name: "Probe", exact: true }).click()
    const bar = page.locator("[data-slot=page-progress]")
    await expect(bar).toHaveCSS("opacity", "1")
    await expect(bar).toHaveText("Loading the page")
    await expect(bar).toBeInViewport({ ratio: 1 })
    const line = bar.locator("span").first()
    await expect(line).toHaveCSS(
      "animation-name",
      reducedMotion === "reduce" ? "none" : "pulse"
    )
    release()
    await expect(bar).toHaveCount(0)
  })
}
