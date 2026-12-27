import { expect, test } from "@playwright/test"
import type { Page } from "@playwright/test"

import { accountMenu, signIn, vietnamese } from "./helpers/sign-in"

const users = "/dashboard/users"

const heading = (page: Page) => page.getByRole("heading", { level: 1 })
const rows = (page: Page) => page.locator("tbody tr")
const menu = (page: Page, name: string) =>
  page.getByRole("navigation").getByRole("link", { name })

async function open(page: Page, name: string, path: string) {
  await page.goto(`/login?${new URLSearchParams({ redirect: path })}`)
  await signIn(page, name)
  await expect(page).toHaveURL(path)
}

test("an admin finds the users in the menu, ten to a page", async ({
  page,
}) => {
  await open(page, "admin", "/dashboard/")
  await expect(accountMenu(page)).toBeEnabled()
  await menu(page, "Users").click()
  await expect(page).toHaveURL(users)
  await expect(page).toHaveTitle("Users")
  await expect(heading(page)).toBeFocused()
  await expect(rows(page)).toHaveCount(10)
  await page.getByRole("link", { name: "Next" }).click()
  await expect(page).toHaveURL(`${users}?page=2`)
  await expect(page.getByText("Page 2 of 3, 24 users")).toBeVisible()
  await page.goBack()
  await expect(page.getByText("Page 1 of 3, 24 users")).toBeVisible()
  const response = await page.reload()
  expect(response?.status()).toBe(200)
  expect(response?.headers()["cache-control"]).toBe("private, no-store")
})

for (const { page: asked, url } of [
  { page: "99", url: `${users}?page=3` },
  { page: "-1", url: users },
  { page: "x", url: users },
]) {
  test(`page ${asked} of the users leads to a page that exists`, async ({
    page,
  }) => {
    await page.goto("/login?redirect=/dashboard/")
    await signIn(page, "admin")
    await expect(menu(page, "Users")).toBeVisible()
    await page.goto(`${users}?page=${asked}`)
    await expect(page).toHaveURL(url)
    await expect(rows(page).first()).toBeVisible()
  })
}

test("others do not see the users, and the address names the role", async ({
  page,
}) => {
  await open(page, "lan", "/dashboard/")
  await expect(menu(page, "Account")).toBeVisible()
  await expect(menu(page, "Users")).toHaveCount(0)
  const response = await page.goto(users)
  expect(response?.status()).toBe(403)
  await expect(heading(page)).toHaveText("You do not have access")
  await expect(page.getByRole("main")).toContainText("the role admin")
  await expect(menu(page, "Account")).toBeVisible()
})

test("the server function refuses a user without the role", async ({
  page,
  browser,
}) => {
  await open(page, "admin", "/dashboard/")
  await expect(accountMenu(page)).toBeEnabled()
  const answered = page.waitForResponse(
    async (response) =>
      response.url().includes("/_serverFn/") &&
      (await response.text()).includes("user01@example.test")
  )
  await menu(page, "Users").click()
  const request = (await answered).request()

  const other = await browser.newPage()
  await open(other, "lan", "/dashboard/")
  const { cookie: _cookie, ...headers } = await request.allHeaders()
  delete headers["x-shown-user"]
  const refused = await other.request.get(request.url(), {
    headers: Object.fromEntries(
      Object.entries(headers).filter(([name]) => !name.startsWith(":"))
    ),
  })
  const answer = await refused.text()
  expect(answer).toContain("role_required")
  expect(answer).not.toContain("user01@example.test")
  await other.close()
})

test("the users are there in Vietnamese", async ({ page }) => {
  await page.goto("/vi/login?redirect=/dashboard/vi/users")
  await signIn(page, "admin", "password", vietnamese)
  await expect(page).toHaveURL("/dashboard/vi/users")
  await expect(heading(page)).toHaveText("Người dùng")
  await page.getByRole("link", { name: "Sau" }).click()
  await expect(page).toHaveURL("/dashboard/vi/users?page=2")
})

for (const { name, roles } of [
  { name: "admin", roles: "admin" },
  { name: "lan", roles: "None" },
]) {
  test(`the account of ${name}@ shows its sign-in and roles`, async ({
    page,
  }) => {
    await open(page, name, "/dashboard/account")
    const row = (label: string) =>
      page.getByRole("row").filter({
        has: page.getByRole("rowheader", { name: label, exact: true }),
      })
    await expect(row("Email")).toContainText(`${name}@example.test`)
    await expect(row("Signed in with")).toContainText("Email and password")
    await expect(row("Roles")).toContainText(roles)
  })
}

test("paging by keyboard keeps the focus on the last page", async ({
  page,
}) => {
  await open(page, "admin", `${users}?page=2`)
  await expect(accountMenu(page)).toBeEnabled()
  const next = page.getByRole("link", { name: "Next" })
  await next.focus()
  await page.keyboard.press("Enter")
  await expect(page).toHaveURL(`${users}?page=3`)
  await expect(page.getByText("Page 3 of 3")).toBeVisible()
  await expect(next).toBeFocused()
})
