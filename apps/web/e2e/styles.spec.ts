import { expect, test } from "@playwright/test"
import type { Page } from "@playwright/test"

import { signIn } from "./helpers/sign-in"

async function readStyles(page: Page) {
  const href = await page
    .locator('link[rel="stylesheet"]')
    .first()
    .getAttribute("href")
  return (await page.request.get(href ?? "")).text()
}

test("an app ships no class that only another app uses", async ({ page }) => {
  await page.goto("/login?redirect=/dashboard/account")
  const web = await readStyles(page)
  await signIn(page, "lan")
  await expect(page).toHaveURL("/dashboard/account")
  const dashboard = await readStyles(page)

  expect(web).toContain(".flex-col")
  expect(dashboard).toContain(".justify-items-start")
  expect(web).not.toContain(".justify-items-start")
})
