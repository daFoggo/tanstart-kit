import { expect, test } from "@playwright/test"

import { loadInParallel } from "./helpers/load-in-parallel"
import { signOut } from "./helpers/sign-in"

test("signs in, refreshes and signs out with Keycloak", async ({
  page,
  context,
}) => {
  await page.goto("/dashboard/account")
  await page.getByRole("link", { name: "Continue with Keycloak" }).click()
  await page.locator("#username").fill("lan")
  await page.locator("#password").fill("password")
  await page.locator("[type=submit]").click()

  await expect(page).toHaveURL("/dashboard/account")
  await expect(page.getByRole("main")).toContainText("Lan Keycloak")

  const html = await (await page.request.get("/dashboard/account")).text()
  expect(html).toMatch(/roles:[^}]*"admin"/)

  await page.goto("/dashboard/users")
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Users")
  await page.goto("/dashboard/account")

  await loadInParallel(page)
  await loadInParallel(page)
  await loadInParallel(page)

  const stolen = await context.cookies("http://localhost:4173")
  await page.reload()
  await signOut(page)
  await expect(page).toHaveURL("/login")

  await context.addCookies(stolen)
  await page.goto("/dashboard/account")
  await expect(page).toHaveURL(/\/login/)
})

test("a refused sign-in returns to the language it came from", async ({
  page,
}) => {
  await page.goto("/dashboard/vi/account")
  await page.getByRole("link", { name: "Tiếp tục với Keycloak" }).click()
  await expect(page.locator("#username")).toBeVisible()
  await page.goto("/auth/callback?error=access_denied")
  await expect(page).toHaveURL(
    "/vi/login?error=failed&redirect=%2Fdashboard%2Fvi%2Faccount"
  )
  await expect(page.getByRole("alert")).toHaveText(
    "Không đăng nhập được. Hãy thử lại."
  )
})
