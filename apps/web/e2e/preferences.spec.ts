import { expect, test } from "@playwright/test"
import type { Page } from "@playwright/test"

import { openAs, signIn, signOut } from "./helpers/sign-in"

const path = "/dashboard/preferences"
const heading = (page: Page) => page.getByRole("heading", { level: 1 })

const open = (page: Page) => openAs(page, "an", path)

const hasName = async (page: Page) =>
  (await page.context().cookies()).some(
    ({ name }) => name === "personal-display-name"
  )

async function save(page: Page, name: string) {
  await page.getByLabel("Display name").fill(name)
  await page.getByRole("button", { name: "Save" }).click()
  await expect(page.getByText("Name saved")).toBeVisible()
}

test("each visitor's HTML has only their own name", async ({ page }) => {
  await open(page)
  const names = ["Quynh", "Minh", "Nobody"]
  const cookies = (await page.context().cookies())
    .map(({ name, value }) => `${name}=${value}`)
    .join("; ")
  const pages = await Promise.all(
    names.map(async (name) => {
      const own = name === "Nobody" ? "" : `; personal-display-name=${name}`
      const response = await fetch(new URL(path, page.url()), {
        headers: { cookie: cookies + own },
      })
      expect(response.headers.get("cache-control")).toBe("private, no-store")
      return response.text()
    })
  )
  for (const [index, html] of pages.entries()) {
    for (const name of ["Quynh", "Minh"]) {
      expect(html.includes(name)).toBe(name === names[index])
    }
  }
})

test("the display name greets until it is emptied or the visitor signs out", async ({
  page,
}) => {
  await open(page)
  await save(page, "Hương")
  await page.reload()
  await expect(page.getByLabel("Display name")).toHaveValue("Hương")
  await page.goto("/dashboard/")
  await expect(heading(page)).toHaveText("Hello, Hương")
  await expect(
    page.getByRole("button", { name: "Account menu of an" })
  ).toBeVisible()

  await page.goto(path)
  await save(page, "")
  await page.goto("/dashboard/")
  await expect(heading(page)).toHaveText("Hello, an")

  await page.goto(path)
  await save(page, "Hương")
  expect(await hasName(page)).toBe(true)
  await signOut(page)
  await expect(page).toHaveURL("/login")
  expect(await hasName(page)).toBe(false)
  await page.goto("/login?redirect=/dashboard/")
  await signIn(page, "minh")
  await expect(heading(page)).toHaveText("Hello, minh")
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

test("the theme and the language apply to both apps", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "light" })
  await open(page)
  const main = page.getByRole("main")
  const saved = page.waitForResponse(
    (response) => response.request().method() === "POST"
  )
  await main.getByRole("button", { name: "Dark" }).click()
  await expect(page.locator("html")).toHaveClass("dark")
  await saved
  await page.goto("/")
  await expect(page.locator("html")).toHaveClass("dark")

  await page.goto(path)
  await main.getByRole("link", { name: /Tiếng Việt/ }).click()
  await expect(page).toHaveURL("/dashboard/vi/preferences")
  await expect(heading(page)).toHaveText("Tuỳ chọn")
})

test("a tab that is still open after the sign-out saves no name", async ({
  page,
  context,
}) => {
  await open(page)
  const other = await context.newPage()
  await other.goto("/dashboard/account")
  await signOut(other)
  await expect(other).toHaveURL("/login")

  await page.getByLabel("Display name").fill("Hương")
  await page.getByRole("button", { name: "Save" }).click()
  await expect(page).toHaveURL(
    "/login?redirect=%2Fdashboard%2Fpreferences&error=ended"
  )
  await other.goto("/login?redirect=/dashboard/")
  await signIn(other, "minh")
  await expect(heading(other)).toHaveText("Hello, minh")
})

test("a new sign-in does not find the name of the person before", async ({
  page,
  context,
}) => {
  await open(page)
  await save(page, "Hương")
  await context.clearCookies({ name: "web" })
  await page.goto("/login?redirect=/dashboard/")
  await signIn(page, "minh")
  await expect(heading(page)).toHaveText("Hello, minh")
  expect(await hasName(page)).toBe(false)
})
