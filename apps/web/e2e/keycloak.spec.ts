import { expect, test } from "@playwright/test"

import { loadInParallel } from "./load-in-parallel"

// Needs `docker compose up -d --wait` and E2E_KEYCLOAK=1.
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

  // Tokens live 50 s in this realm, so each round refreshes.
  await loadInParallel(page)
  await loadInParallel(page)
  await loadInParallel(page)

  const stolen = await context.cookies("http://localhost:4173")
  await page.reload()
  await page.getByRole("button", { name: "Sign out" }).click()
  await expect(page).toHaveURL("/login")

  // Keycloak ended the session, so a copy of the cookie is useless.
  await context.addCookies(stolen)
  await page.goto("/account")
  await expect(page).toHaveURL(/\/login/)
})
