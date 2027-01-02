import { globSync, readFileSync } from "node:fs"

import { expect, test } from "@playwright/test"

import { openAs } from "./helpers/sign-in"

const builtFiles = (output: string) =>
  globSync(`${output}/{server,public}/**/*.{js,mjs}`, { cwd: "../dashboard" })

const withTheMarker = (files: string[]) =>
  files.filter((file) =>
    readFileSync(`../dashboard/${file}`, "utf8").includes("probe-page")
  )

test("only the build for the tests holds the test pages", () => {
  const normal = builtFiles(".output")
  expect(normal.length).toBeGreaterThan(0)
  expect(withTheMarker(builtFiles(".output/e2e")).length).toBeGreaterThan(0)
  expect(withTheMarker(normal)).toEqual([])
})

test("a guest gets a redirect from a test page, not the page", async ({
  request,
}) => {
  for (const name of ["probe", "probe-form", "probe-static", "probe-admin"]) {
    // oxlint-disable-next-line no-await-in-loop -- one page after the other
    const response = await request.get(`/dashboard/${name}`, {
      maxRedirects: 0,
    })
    expect(response.status()).toBe(307)
    expect(response.headers().location).toContain("/login")
  }
})

test("a page that needs a role names it to others", async ({ page }) => {
  await openAs(page, "admin", "/dashboard/probe-admin")
  await expect(page.getByRole("main")).toContainText("Only an admin")
  await page.context().clearCookies()
  await openAs(page, "lan", "/dashboard/probe")
  const response = await page.goto("/dashboard/probe-admin")
  expect(response?.status()).toBe(403)
  await expect(page.getByRole("main")).toContainText("admin")
})

test("a new item shows what the backend refuses, and then is listed", async ({
  page,
}) => {
  await openAs(page, `items-${Date.now()}`, "/dashboard/probe")
  const name = page.getByRole("textbox", { name: "Name" })
  const create = page.getByRole("button", { name: "Add" })
  await name.fill("Item 01")
  await create.click()
  await expect(name).toHaveAccessibleDescription(
    "An item with this name exists already."
  )
  await name.fill("a/b")
  await create.click()
  await expect(name).toHaveAccessibleDescription(
    "This value is not accepted. Try another one."
  )
  await name.fill("broken")
  await create.click()
  await expect(page.getByRole("main").getByRole("alert")).toHaveText(
    "Could not create the item. Try again."
  )
  await name.fill("Added now")
  await create.click()
  await expect(page.getByText("Item created")).toBeVisible()
  await page.goto("/dashboard/probe?q=added")
  await expect(page.getByRole("cell", { name: "Added now" })).toBeVisible()
})
