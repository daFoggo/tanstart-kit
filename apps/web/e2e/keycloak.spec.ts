import { expect, test } from "@playwright/test"

import { loadInParallel } from "./helpers/load-in-parallel"

test("signs in, refreshes and signs out with Keycloak", async ({
  page,
  context,
}) => {
  await page.goto("/account")
  await page.getByRole("link", { name: "Continue with Keycloak" }).click()
  await page.locator("#username").fill("lan")
  await page.locator("#password").fill("password")
  await page.locator("[type=submit]").click()

  await expect(page).toHaveURL("/account")
  const heading = page.getByRole("heading", { level: 1 })
  await expect(heading).toHaveText("Lan Keycloak")

  // why: no page shows the roles, but the page data that React reads holds them
  const html = await (await page.request.get("/account")).text()
  expect(html).toMatch(/roles:[^}]*"admin"/)

  // why: tokens live 50 s in this realm, so each round refreshes
  await loadInParallel(page)
  await loadInParallel(page)
  await loadInParallel(page)

  const stolen = await context.cookies("http://localhost:4173")
  await page.reload()
  await page.getByRole("button", { name: "Sign out" }).click()
  await expect(page).toHaveURL("/login")

  // why: Keycloak ended the session, so a copy of the cookie must be useless
  await context.addCookies(stolen)
  await page.goto("/account")
  await expect(page).toHaveURL(/\/login/)
})

test("a refused sign-in returns to the language it came from", async ({
  page,
}) => {
  await page.goto("/vi/account")
  await page.getByRole("link", { name: "Tiếp tục với Keycloak" }).click()
  await expect(page.locator("#username")).toBeVisible()
  await page.goto("/auth/callback?error=access_denied")
  await expect(page).toHaveURL(
    "/vi/login?error=failed&redirect=%2Fvi%2Faccount"
  )
  await expect(page.getByRole("alert")).toHaveText(
    "Không đăng nhập được. Hãy thử lại."
  )
})
