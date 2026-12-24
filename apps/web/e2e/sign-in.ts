import type { Page } from "@playwright/test"

const english = { email: "Email", password: "Password", submit: "Sign in" }

export async function signIn(
  page: Page,
  name: string,
  password = "password",
  labels = english
) {
  await page.getByLabel(labels.email).fill(`${name}@example.test`)
  await page.getByLabel(labels.password).fill(password)
  await page.getByRole("button", { name: labels.submit }).click()
}
