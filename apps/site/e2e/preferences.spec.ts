import { expect, test } from "@playwright/test"
import type { Page } from "@playwright/test"

import { openAs, personMenu } from "./helpers/open-as"

const path = "/examples/preferences"

const open = (page: Page) => openAs(page, "admin", path)
const greeting = (page: Page, name: string) =>
  page.getByRole("heading", { name: `Hello, ${name}`, exact: true })

async function save(page: Page, name: string) {
  await page.getByLabel("Display name").fill(name)
  await page.getByRole("button", { name: "Save" }).click()
  await expect(page.getByText("Name saved")).toBeVisible()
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
  await context.clearCookies({ name: "web" })
  await page.goto(path)
  await expect(greeting(page, "Lan Nguyễn")).toBeVisible()
})
