import type { Page } from "@playwright/test"

export async function signIn(page: Page, name: string, password = "password") {
  await page.getByLabel("Email").fill(`${name}@example.test`)
  await page.getByLabel("Password").fill(password)
  await page.getByRole("button", { name: "Sign in" }).click()
}
