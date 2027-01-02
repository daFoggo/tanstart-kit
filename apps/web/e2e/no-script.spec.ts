import { expect, test } from "@playwright/test"
import type { Browser, Page } from "@playwright/test"

import { broken, failAt } from "./helpers/broken"
import { signIn } from "./helpers/sign-in"

test.use({ javaScriptEnabled: false })

async function signInElsewhere(browser: Browser, page: Page, name: string) {
  const context = await browser.newContext({ javaScriptEnabled: true })
  const other = await context.newPage()
  await other.goto("/login?redirect=/")
  await signIn(other, name)
  await expect(other).toHaveURL("/")
  await page.context().addCookies(await context.cookies())
  await context.close()
}

test("the sign-in says that it needs JavaScript", async ({ page }) => {
  await page.goto("/login")
  const note = page.locator("noscript").getByRole("note")
  await expect(note).toBeVisible()
  await expect(note).toContainText("Signing in needs JavaScript.")
})

test("the password field does not look closed", async ({ page }) => {
  await page.goto("/login")
  const field = page.locator("[data-slot=input-group]")
  await expect(field.getByLabel("Password", { exact: true })).toBeEnabled()
  await expect(field).toHaveCSS("opacity", "1")
  await expect(field.getByRole("button")).toBeHidden()
})

test("a missing or broken page names the failure in the title of the tab", async ({
  page,
}) => {
  await page.goto("/login")
  expect(await page.title()).toBe("Sign in")
  await page.goto("/missing")
  expect(await page.title()).toBe("Page not found")
  await failAt(page, "loader")
  await page.goto(broken)
  expect(await page.title()).toBe("Something went wrong")
})

test("an unavailable page can be tried again, and has its own title", async ({
  browser,
  page,
}) => {
  const name = `busy-no-script-${Date.now()}`
  await signInElsewhere(browser, page, name)

  await page.goto("/dashboard/probe")
  expect(await page.title()).toBe("The service is unavailable")
  await page.getByRole("link", { name: "Try again" }).click()
  await expect(page.getByRole("main")).toContainText(`${name}@example.test`)
  expect(await page.title()).toBe("Probe")
})

test("a missing page of the dashboard names that in the title of the tab", async ({
  browser,
  page,
}) => {
  await signInElsewhere(browser, page, "gone")
  for (const path of ["/dashboard/missing", "/dashboard/probe"]) {
    // oxlint-disable-next-line no-await-in-loop -- one tab opens one page after the other
    await page.goto(path)
    // oxlint-disable-next-line no-await-in-loop -- one tab opens one page after the other
    expect(await page.title(), path).toBe("Page not found")
  }
})
