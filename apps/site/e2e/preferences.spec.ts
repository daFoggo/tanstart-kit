import { expect, test } from "@playwright/test"
import type { Page } from "@playwright/test"

import { holdRequests } from "../../web/e2e/helpers/hold-requests"
import { openAs, personMenu, resetSample } from "./helpers/open-as"

const path = "/examples/preferences"

const open = (page: Page) => openAs(page, "admin", path)
const greeting = (page: Page, name: string) =>
  page.getByRole("heading", { name: `Hello, ${name}`, exact: true })

async function save(page: Page, name: string) {
  await page.getByLabel("Display name").fill(name)
  const saved = page.waitForResponse(
    (response) => response.request().method() === "POST"
  )
  await page.getByRole("button", { name: "Save" }).click()
  await saved
  await expect(page.getByText("Name saved").first()).toBeVisible()
}

async function changePerson(page: Page, name: string) {
  await personMenu(page).click()
  await page.getByRole("menuitem", { name: `Change to ${name}` }).click()
  await expect(
    page.getByRole("button", { name: `Account menu of ${name}` })
  ).toBeEnabled()
}

test("each visitor's HTML has only their own name", async ({ page }) => {
  await open(page)
  const names = ["Quynh", "Huong", "Nobody"]
  const cookies = (await page.context().cookies())
    .map(({ name, value }) => `${name}=${value}`)
    .join("; ")
  const pages = await Promise.all(
    names.map(async (name) => {
      const own =
        name === "Nobody"
          ? ""
          : `; personal-display-name=sample-admin%20${name}`
      const response = await fetch(new URL(path, page.url()), {
        headers: { cookie: cookies + own },
      })
      expect(response.headers.get("cache-control")).toBe("private, no-store")
      return response.text()
    })
  )
  for (const [index, html] of pages.entries()) {
    for (const name of ["Quynh", "Huong"]) {
      expect(html.includes(name)).toBe(name === names[index])
    }
  }
})

test("the display name greets until it is emptied or the person changes", async ({
  page,
}) => {
  await open(page)
  await expect(greeting(page, "Lan Nguyễn")).toBeVisible()
  await save(page, "Hương")
  await expect(greeting(page, "Hương")).toBeVisible()
  await page.reload()
  await expect(page.getByLabel("Display name")).toHaveValue("Hương")
  await save(page, "")
  await expect(greeting(page, "Lan Nguyễn")).toBeVisible()
  await save(page, "Hương")
  await changePerson(page, "Minh Trần")
  await expect(greeting(page, "Minh Trần")).toBeVisible()
  await expect(page.getByLabel("Display name")).toHaveValue("")
})

test("reads once on a page load and again after a save", async ({ page }) => {
  await open(page)
  const calls: string[] = []
  page.on("request", (request) => {
    if (request.url().includes("/_serverFn/")) calls.push(request.method())
  })
  await page.reload({ waitUntil: "networkidle" })
  expect(calls).toEqual([])
  await save(page, "Lan")
  await expect(page.getByRole("button", { name: "Save" })).toBeEnabled()
  expect(calls).toEqual(["POST", "GET"])
})

test("a tab that still shows the person before saves no name", async ({
  page,
  context,
}) => {
  await open(page)
  const other = await context.newPage()
  await openAs(other, "member", path)
  await page.getByLabel("Display name").fill("Hương")
  await page.getByRole("button", { name: "Save" }).click()
  await expect(greeting(page, "Minh Trần")).toBeVisible()
  await expect(page.getByLabel("Display name")).toHaveValue("")
})

test("a new sign-in does not find the name of the person before", async ({
  page,
  context,
}) => {
  await open(page)
  await save(page, "Hương")
  await context.clearCookies({ name: /web$/ })
  await page.goto(path)
  await expect(greeting(page, "Lan Nguyễn")).toBeVisible()
})

test("what one person typed does not stay when another tab changes the person", async ({
  page,
  context,
}) => {
  await open(page)
  await page.getByLabel("Display name").fill("Hương")
  const other = await context.newPage()
  await openAs(other, "member", path)
  await page.evaluate(() => window.dispatchEvent(new Event("visibilitychange")))
  await expect(greeting(page, "Minh Trần")).toBeVisible()
  await expect(page.getByLabel("Display name")).toHaveValue("")
})

test("a reset empties the field after a save", async ({ page }) => {
  await open(page)
  await save(page, "Hương")
  await resetSample(page)
  await expect(greeting(page, "Lan Nguyễn")).toBeVisible()
  await expect(page.getByLabel("Display name")).toHaveValue("")
})

test("text typed while a name is saved stays, with the focus", async ({
  page,
}) => {
  await open(page)
  const release = await holdRequests(page, "**/_serverFn/**", "POST")
  const field = page.getByLabel("Display name")
  await field.fill("Hương")
  await field.press("Enter")
  await field.pressSequentially(" Lan")
  release()
  await expect(greeting(page, "Hương")).toBeVisible()
  await expect(page.getByText("Name saved")).toBeVisible()
  await expect(field).toHaveValue("Hương Lan")
  await expect(field).toBeFocused()
})

test("a saved name stays in the field when it cannot be read again", async ({
  page,
}) => {
  await open(page)
  const field = page.getByLabel("Display name")
  await save(page, "Hương")
  await expect(greeting(page, "Hương")).toBeVisible()
  await expect(page.getByText("Name saved")).toBeHidden({ timeout: 15_000 })
  await page.route("**/_serverFn/**", (route) =>
    route.request().method() === "GET" ? route.abort() : route.fallback()
  )
  await field.fill("Lan")
  await page.getByRole("button", { name: "Save" }).click()
  await expect(page.getByText("Name saved")).toBeVisible({ timeout: 15_000 })
  await expect(greeting(page, "Hương")).toBeVisible()
  await expect(field).toHaveValue("Lan")
  await field.fill("Hương")
  await field.blur()
  await page.unroute("**/_serverFn/**")
  await page.evaluate(() => window.dispatchEvent(new Event("visibilitychange")))
  await expect(greeting(page, "Lan")).toBeVisible()
  await expect(field).toHaveValue("Hương")
})

for (const before of ["Hương", ""]) {
  test(`"${before}" typed again while another name is saved stays`, async ({
    page,
  }) => {
    await open(page)
    const field = page.getByLabel("Display name")
    if (before) {
      await save(page, before)
      await expect(greeting(page, before)).toBeVisible()
    }
    const release = await holdRequests(page, "**/_serverFn/**", "POST")
    await field.fill("Lan")
    await field.evaluate((input: HTMLInputElement, typed) => {
      input.form?.requestSubmit()
      input.setRangeText(typed, 0, input.value.length, "end")
      input.dispatchEvent(new Event("input", { bubbles: true }))
      input.blur()
    }, before)
    release()
    await expect(greeting(page, "Lan")).toBeVisible()
    await expect(page.getByRole("button", { name: "Save" })).toBeEnabled()
    await expect(field).toHaveValue(before)
  })
}

test("no answer about the name may be kept by a cache", async ({ page }) => {
  await open(page)
  const read = page.waitForRequest(
    (request) =>
      request.url().includes("/_serverFn/") && request.method() === "GET"
  )
  await save(page, "Hương")
  const request = await read
  const { cookie: _cookie, ...headers } = await request.allHeaders()
  const guest = await fetch(request.url(), {
    headers: Object.fromEntries(
      Object.entries(headers).filter(([name]) => !name.startsWith(":"))
    ),
  })
  expect(guest.status).toBe(200)
  expect(guest.headers.get("cache-control")).toBe("private, no-store")
})
