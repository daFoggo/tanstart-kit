import { expect, test } from "@playwright/test"
import type { Page } from "@playwright/test"

import { holdRequests, holdScripts } from "../../web/e2e/helpers/hold-requests"
import { recordProblems } from "../../web/e2e/helpers/problems"
import { openAs } from "./helpers/open-as"

async function open(page: Page, path: string) {
  await openAs(page, "member", path)
  await expect(page.getByRole("button", { name: "New project" })).toBeEnabled()
}

const rows = (page: Page) => page.locator("tbody tr")

test("the sign-in returns to the same rows", async ({ page }) => {
  await open(page, "/examples/projects?sort=-name&page=2")
  await expect(rows(page)).toHaveCount(10)
  await expect(rows(page).first()).toContainText("Atlas 25")
})

test("the first HTML has the rows and the browser does not read them again", async ({
  page,
}) => {
  await open(page, "/examples/projects")
  const calls: string[] = []
  page.on("request", (request) => {
    if (request.url().includes("/_serverFn/")) calls.push(request.url())
  })
  const problems = recordProblems(page)
  const response = await page.reload({ waitUntil: "networkidle" })
  expect(await response?.text()).toContain("Atlas 10")
  await expect(rows(page)).toHaveCount(10)
  expect(calls).toEqual([])
  expect(problems).toEqual([])
})

test("sort, page and search are in the URL, and Back returns", async ({
  page,
}) => {
  await open(page, "/examples/projects")
  const name = page.getByRole("columnheader", { name: "Name" })
  const owner = page.getByRole("columnheader", { name: "Owner" })
  const created = page.getByRole("columnheader", { name: "Created" })
  await expect(created).toHaveAttribute("aria-sort", "descending")
  await expect(name).not.toHaveAttribute("aria-sort")
  await expect(owner).not.toHaveAttribute("aria-sort")

  await owner.getByRole("link").click()
  await expect(page).toHaveURL("/examples/projects?sort=owner")
  await expect(owner).toHaveAttribute("aria-sort", "ascending")
  await owner.getByRole("link").click()
  await expect(page).toHaveURL("/examples/projects?sort=-owner")
  await expect(owner).toHaveAttribute("aria-sort", "descending")
  await expect(rows(page).first()).toContainText("Chi")

  await page.getByRole("link", { name: "Next" }).click()
  await expect(page).toHaveURL("/examples/projects?sort=-owner&page=2")
  await expect(page.getByText("Page 2 of 4")).toBeVisible()

  await page.getByRole("searchbox").fill("atlas 3")
  await page.getByRole("button", { name: "Search", exact: true }).click()
  await expect(rows(page)).toHaveCount(6)
  await expect(page.getByText("Page 1 of 1")).toBeVisible()

  await page.goBack()
  await expect(page).toHaveURL("/examples/projects?sort=-owner&page=2")
  await expect(page.getByRole("searchbox")).toHaveValue("")
  await expect(rows(page)).toHaveCount(10)
})

test("a search for a number finds it, also from a typed URL", async ({
  page,
}) => {
  await open(page, "/examples/projects")
  await page.getByRole("searchbox").fill("35")
  await page.getByRole("button", { name: "Search", exact: true }).click()
  await expect(rows(page)).toHaveCount(1)

  await expect(page.getByRole("searchbox")).toHaveValue("35")

  await page.goto("/examples/projects?q=35")
  await expect(page.getByRole("searchbox")).toHaveValue("35")
  await expect(rows(page)).toHaveCount(1)
})

test("wrong values in the URL fall back", async ({ page }) => {
  await open(page, "/examples/projects")
  await page.goto("/examples/projects?sort=hack&page=-1")
  await expect(page).toHaveURL("/examples/projects")
  await expect(rows(page).first()).toContainText("Atlas 01")

  await page.goto("/examples/projects?page=99")
  await expect(page).toHaveURL("/examples/projects?page=4")
  await page.goto("/vi/examples/projects?page=99")
  await expect(page).toHaveURL("/vi/examples/projects?page=4")
  await expect(page.getByText("Trang 4 / 4")).toBeVisible()
})

test("no match says so, and clearing the search keeps the sort", async ({
  page,
}) => {
  await open(page, "/examples/projects")
  await page.goto("/examples/projects?q=zzz&sort=owner")
  await expect(page.getByText("No projects found")).toBeVisible()
  await page.getByRole("link", { name: "Clear search" }).first().click()
  await expect(page).toHaveURL("/examples/projects?sort=owner")
  await expect(rows(page)).toHaveCount(10)
})

test("only the menu marks the page that is open", async ({ page }) => {
  await open(page, "/examples/projects")
  for (const search of ["?q=zzz", "?page=2", "?sort=name&page=2"]) {
    // oxlint-disable-next-line no-await-in-loop -- one page after the other
    await page.goto(`/examples/projects${search}`)
    // oxlint-disable-next-line no-await-in-loop -- one page after the other
    await expect(
      page.getByRole("main").locator("a[aria-current=page]")
    ).toHaveCount(0)
  }
})

test("a search from the keyboard keeps the focus", async ({ page }) => {
  await open(page, "/examples/projects")
  const box = page.getByRole("searchbox")
  await box.fill(" atlas 3 ")
  await box.press("Enter")
  await expect(rows(page)).toHaveCount(6)
  await expect(box).toHaveValue("atlas 3")
  await expect(box).toBeFocused()

  await box.fill("35")
  await box.press("Enter")
  await expect(rows(page)).toHaveCount(1)
  await page.goBack()
  await expect(rows(page)).toHaveCount(6)
  await expect(box).toHaveValue("atlas 3")
})

test("a search before the page is ready keeps the sort", async ({ page }) => {
  await open(page, "/examples/projects?sort=-owner")
  const release = await holdScripts(page)
  await page.reload({ waitUntil: "commit" })
  await page.getByRole("searchbox").fill("atlas 3")
  await page.getByRole("searchbox").press("Enter")
  await expect(page).toHaveURL(/sort=-owner/)
  release()
  await expect(rows(page)).toHaveCount(6)
})

test("text that was not sent goes away with the list it was for", async ({
  page,
}) => {
  await open(page, "/examples/projects")
  const box = page.getByRole("searchbox")
  await box.fill("unsent")
  await page.getByRole("link", { name: "Owner" }).click()
  await expect(page).toHaveURL("/examples/projects?sort=owner")
  await expect(box).toHaveValue("")

  await box.fill("unsent")
  await page.goBack()
  await expect(page).toHaveURL("/examples/projects")
  await expect(box).toHaveValue("")
  await page.goForward()
  await expect(page).toHaveURL("/examples/projects?sort=owner")
  await expect(box).toHaveValue("")
})

test("text typed while the results load stays", async ({ page }) => {
  await open(page, "/examples/projects")
  const release = await holdRequests(page, "**/_serverFn/**")
  const box = page.getByRole("searchbox")
  await box.fill("3")
  await box.press("Enter")
  await expect(page).toHaveURL(/q=%223%22/)
  await box.pressSequentially("5")
  release()
  await expect(rows(page).first()).toContainText("Atlas 03")
  await expect(box).toHaveValue("35")
})

test("text typed before the page is ready stays", async ({ page }) => {
  await open(page, "/examples/projects")
  const release = await holdScripts(page)
  await page.reload({ waitUntil: "commit" })
  const box = page.getByRole("searchbox")
  await box.fill("atlas 3")
  release()
  await expect(page.getByRole("button", { name: "New project" })).toBeEnabled()
  await expect(box).toHaveValue("atlas 3")
  await box.press("Enter")
  await expect(rows(page)).toHaveCount(6)
})

test("a screen reader hears how many rows a search found", async ({ page }) => {
  await open(page, "/examples/projects")
  const status = page.getByRole("status").filter({ hasText: "projects" })
  await expect(status).toHaveText("Page 1 of 4, 35 projects")
  await status.evaluate((element) => {
    element.dataset.same = "yes"
  })
  await page.getByRole("searchbox").fill("zzz")
  await page.keyboard.press("Enter")
  await expect(status).toHaveText("Page 1 of 1, 0 projects")
  await expect(status).toHaveAttribute("data-same", "yes")
  await page
    .getByRole("link", { name: "Clear search" })
    .filter({ hasText: "Clear search" })
    .click()
  await expect(status).toHaveText("Page 1 of 4, 35 projects")
  await expect(page.getByRole("searchbox")).toBeFocused()
})

test("the dialog fits a short window and scrolls", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 256 })
  await open(page, "/examples/projects")
  await page.getByRole("button", { name: "New project" }).click()
  const dialog = page.getByRole("dialog")
  await dialog.getByLabel("Name").fill("unavailable")
  await dialog.getByRole("button", { name: "Create project" }).click()
  await expect(dialog.getByRole("alert")).toBeVisible()
  const box = await dialog.boundingBox()
  expect(box?.y).toBeGreaterThanOrEqual(0)
  expect((box?.y ?? 0) + (box?.height ?? 0)).toBeLessThanOrEqual(256)
  await dialog.getByRole("button", { name: "Cancel" }).click()
  await expect(dialog).toBeHidden()
})
