import { expect } from "@playwright/test"
import type { Page } from "@playwright/test"

export const personMenu = (page: Page) =>
  page.getByRole("button", { name: /^(?:Account menu|Menu tài khoản)/ })

export async function openAs(
  page: Page,
  who: "admin" | "member",
  path: string
) {
  await page.goto(`/login?${new URLSearchParams({ as: who, redirect: path })}`)
  await expect(page).toHaveURL(path)
  await expect(personMenu(page)).toBeEnabled()
}

export async function resetSample(page: Page) {
  await personMenu(page).click()
  await page.getByRole("menuitem", { name: "Reset the sample data" }).click()
}
