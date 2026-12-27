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

export async function signOut(page: Page, menu?: RegExp, item = "Sign out") {
  await accountMenu(page, menu).click()
  await page.getByRole("menuitem", { name: item }).click()
}
