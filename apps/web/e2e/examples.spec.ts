import { expect, test } from "@playwright/test"
import type { Page } from "@playwright/test"

import { holdRequests } from "./helpers/hold-requests"
import { accountMenu, openAs, signIn } from "./helpers/sign-in"

const heading = (page: Page) => page.getByRole("heading", { level: 1 })

const menu = (page: Page, name: string) =>
  page
    .getByRole("navigation", { name: /^(?:Main menu|Menu chính)$/ })
    .getByRole("link", { name, exact: true })

test("another try on the overview keeps the focus", async ({ page }) => {
  await page.goto("/login?redirect=/dashboard/")
  await signIn(page, "no-list")
  const retry = page.getByRole("button", { name: "Try again" })
  await expect(retry).toBeEnabled()
  await retry.focus()
  const answered = page.waitForResponse(/_serverFn/)
  await page.keyboard.press("Enter")
  await answered
  await expect(retry).toBeEnabled()
  await expect(retry).toBeFocused()
})

test("a screen reader hears how many rows a search found", async ({ page }) => {
  await page.goto("/login?redirect=/dashboard/projects")
  await signIn(page, "lan")
  await expect(accountMenu(page)).toBeEnabled()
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
    .getByRole("main")
    .getByRole("link", { name: "Clear search" })
    .filter({ hasText: "Clear search" })
    .click()
  await expect(status).toHaveText("Page 1 of 4, 35 projects")
  await expect(page.getByRole("searchbox")).toBeFocused()
})

test("the dialog fits a short window and scrolls", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 256 })
  await page.goto("/login?redirect=/dashboard/projects")
  await signIn(page, "lan")
  await page.waitForURL("/dashboard/projects")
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

test("the projects that came after another try get the focus", async ({
  page,
}) => {
  await page.goto("/login?redirect=/dashboard/preferences")
  await signIn(page, "lan")
  await expect(accountMenu(page)).toBeEnabled()
  await page.route(/_serverFn/, (route) => route.abort())
  await page
    .getByRole("navigation", { name: "Main menu" })
    .getByRole("link", { name: "Overview" })
    .click()
  const retry = page.getByRole("button", { name: "Try again" })
  await expect(retry).toBeEnabled()
  await page.unroute(/_serverFn/)
  const release = await holdRequests(page, "**/_serverFn/**")
  await retry.focus()
  await page.keyboard.press("Enter")
  await expect(retry).toHaveAttribute("aria-disabled", "true")
  await expect(retry.locator("[data-slot=spinner]")).toBeVisible()
  await expect(retry).not.toHaveCSS("cursor", "pointer")
  release()
  await expect(
    page.getByRole("table", { name: "Newest projects" })
  ).toBeVisible()
  await expect(
    page.getByRole("heading", { name: "Newest projects" })
  ).toBeFocused()
})

test("the overview shows the five newest projects", async ({ page }) => {
  await openAs(page, "an", "/dashboard/")
  const projects = page
    .getByRole("table", { name: "Newest projects" })
    .locator("tbody tr")
  await expect(projects).toHaveCount(5)
  await expect(projects.first()).toContainText("Project 01")
  await page.getByRole("link", { name: /^All projects \(\d+\)$/ }).click()
  await expect(page).toHaveURL("/dashboard/projects")
})

test("the overview starts a project", async ({ page }, { testId }) => {
  await openAs(page, `starter-${testId}-${Date.now()}`, "/dashboard/")
  await page.getByRole("button", { name: "New project" }).click()
  await page.getByRole("textbox", { name: "Name" }).fill("From the overview")
  await page.getByRole("button", { name: "Create project" }).click()
  await expect(page).toHaveURL("/dashboard/projects")
  await expect(
    page.getByRole("cell", { name: "From the overview" })
  ).toBeVisible()
})

test("the overview without a project offers to create one, not a list", async ({
  page,
}) => {
  await openAs(page, "no-projects", "/dashboard/")
  await expect(page.getByText("No projects yet")).toBeVisible()
  await expect(page.getByRole("button", { name: "New project" })).toBeEnabled()
  await expect(page.getByRole("link", { name: /All projects/ })).toHaveCount(0)
})

test("the overview offers nothing that the backend refuses", async ({
  page,
}) => {
  await openAs(page, "refused", "/dashboard/")
  await expect(page.getByRole("main").getByRole("alert")).toHaveText(
    "Your account cannot see the projects."
  )
  await expect(page.getByRole("button", { name: "New project" })).toHaveCount(0)
  await expect(page.getByRole("link", { name: /All projects/ })).toHaveCount(0)

  const html = await (await page.request.get("/dashboard/")).text()
  expect(html).toContain("Your account cannot see the projects.")
  expect(html).not.toMatch(/New project<|All projects<|Try again</)

  const release = await holdRequests(page, "**/_serverFn/**")
  const asked = page.waitForRequest(/_serverFn/)
  await page.evaluate(() => window.dispatchEvent(new Event("visibilitychange")))
  await asked
  await page.evaluate(
    () =>
      new Promise((done) => {
        requestAnimationFrame(() => requestAnimationFrame(done))
      })
  )
  expect(await page.getByRole("button", { name: "New project" }).count()).toBe(
    0
  )
  expect(await page.getByRole("main").getByRole("alert").textContent()).toBe(
    "Your account cannot see the projects."
  )
  release()
})

test("the overview shows a long name whole", async ({ page }, { testId }) => {
  await openAs(page, `long-${testId}-${Date.now()}`, "/dashboard/")
  await page.getByRole("button", { name: "New project" }).click()
  await page.getByRole("textbox", { name: "Name" }).fill("W".repeat(100))
  await page.getByRole("button", { name: "Create project" }).click()
  await expect(page).toHaveURL("/dashboard/projects")
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto("/dashboard/")
  const name = page.getByText("W".repeat(100))
  await expect(name).toBeInViewport({ ratio: 1 })
  expect(
    await name.evaluate((text) =>
      Math.max(
        text.scrollHeight - text.clientHeight,
        text.scrollWidth - text.clientWidth
      )
    )
  ).toBeLessThanOrEqual(1)
})

test("the overview works without the projects", async ({ page }) => {
  await openAs(page, "no-list", "/dashboard/")
  await expect(page.getByRole("main").getByRole("alert")).toHaveText(
    "Could not load the projects."
  )
  await expect(page.getByRole("button", { name: "Try again" })).toBeEnabled()
  await expect(page.getByRole("link", { name: "All projects" })).toBeVisible()
  await menu(page, "Account").click()
  await expect(heading(page)).toHaveText("Account")
})

for (const path of ["projects", "account"]) {
  test(`/${path} ends a session that the backend refuses`, async ({ page }) => {
    await page.goto(`/login?redirect=/dashboard/${path}`)
    await signIn(page, "blocked")
    await expect(page).toHaveURL(
      `/login?redirect=%2Fdashboard%2F${path}&error=ended`
    )
  })
}

test("a session that the backend ended leaves the overview", async ({
  page,
}) => {
  await page.goto("/login?redirect=%2Fdashboard%2F")
  await signIn(page, "blocked")
  await expect(page).toHaveURL("/login?redirect=%2Fdashboard%2F&error=ended")
})
