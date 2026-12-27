import { expect } from "@playwright/test"
import type { Page } from "@playwright/test"

const english = { email: "Email", password: "Password", submit: "Sign in" }

export const vietnamese = {
  email: "Email",
  password: "Mật khẩu",
  submit: "Đăng nhập",
}

export async function signIn(
  page: Page,
  name: string,
  password = "password",
  labels = english
) {
  await page.getByLabel(labels.email).fill(`${name}@example.test`)
  await page.getByLabel(labels.password, { exact: true }).fill(password)
  await page.getByRole("button", { name: labels.submit }).click()
}

export const accountMenu = (page: Page, name = /^Account menu/) =>
  page.getByRole("button", { name })

export async function openAs(page: Page, name: string, path: string) {
  const isVietnamese = path.startsWith("/dashboard/vi/")
  const login = isVietnamese ? "/vi/login" : "/login"
  await page.goto(`${login}?${new URLSearchParams({ redirect: path })}`)
  await signIn(page, name, "password", isVietnamese ? vietnamese : undefined)
  await expect(page).toHaveURL(path)
  if (!path.startsWith("/dashboard")) return
  const menu = page.getByRole("button", {
    name: /^(Show or hide the menu|Ẩn hoặc hiện menu)$/,
  })
  await expect(menu).toHaveCount(1)
  await expect(menu).toBeEnabled()
}

export async function signOut(page: Page, menu?: RegExp, item = "Sign out") {
  await accountMenu(page, menu).click()
  await page.getByRole("menuitem", { name: item }).click()
}
