import { expect, test } from "@playwright/test"

import { signIn } from "./sign-in"

test("shows a refused permission, and the way home", async ({ page }) => {
  await page.goto("/login?redirect=/account")
  await signIn(page, "forbidden")
  const heading = page.getByRole("heading", { level: 1 })
  await expect(heading).toHaveText("You do not have access")

  const response = await page.goto("/account")
  expect(response?.status()).toBe(403)
  expect(await response?.text()).toContain("You do not have access")
  await expect(page.getByRole("button", { name: "Try again" })).toHaveCount(0)
  await expect(page.getByRole("button", { name: "Sign out" })).toBeVisible()

  await page.getByRole("link", { name: "Go to the home page" }).click()
  await expect(page).toHaveURL("/")
  await expect(heading).toHaveText("Project ready!")
})

test("offers another try when the backend is down", async ({ page }) => {
  await page.goto("/login?redirect=/account")
  await signIn(page, "down")
  await expect(page.getByRole("button", { name: "Try again" })).toBeVisible()

  const response = await page.goto("/account")
  expect(response?.status()).toBe(500)
  await expect(page.getByRole("button", { name: "Try again" })).toBeVisible()
})
