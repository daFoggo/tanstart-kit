import { expect, test } from "@playwright/test"
import type { Page } from "@playwright/test"

import { recordProblems } from "./problems"
import { signIn } from "./sign-in"

const signInVietnamese = (page: Page, name: string) =>
  signIn(page, name, "password", {
    email: "Email",
    password: "Mật khẩu",
    submit: "Đăng nhập",
  })

for (const [path, lang, heading] of [
  ["/", "en", "Project ready!"],
  ["/vi/", "vi", "Dự án đã sẵn sàng!"],
] as const) {
  test(`${path} is a page in ${lang}`, async ({ page }) => {
    const problems = recordProblems(page)
    await page.goto(path, { waitUntil: "networkidle" })
    await expect(page.locator("html")).toHaveAttribute("lang", lang)
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(heading)
    await expect(page).toHaveTitle(heading)
    expect(problems).toEqual([])
  })
}

test("each page has its own title in the tab", async ({ page }) => {
  await page.goto("/preferences")
  await expect(page).toHaveTitle("Preferences")
  await page.goto("/vi/preferences")
  await expect(page).toHaveTitle("Tùy chọn")
  await page.goto("/login?redirect=/account")
  await expect(page).toHaveTitle("Sign in")
  await signIn(page, "lan")
  await expect(page).toHaveTitle("Account")
  await page.goto("/projects")
  await expect(page).toHaveTitle("Projects")
})

test("an unknown Vietnamese page is a Vietnamese 404", async ({ page }) => {
  const response = await page.goto("/vi/missing")
  expect(response?.status()).toBe(404)
  await expect(page.locator("html")).toHaveAttribute("lang", "vi")
  await expect(page.getByText("Không tìm thấy trang")).toBeVisible()
})

test("the switch keeps the path and the search string", async ({ page }) => {
  await page.goto("/login?redirect=%2Faccount&error=failed")
  await page.getByRole("link", { name: "Tiếng Việt" }).click()
  await expect(page).toHaveURL("/vi/login?redirect=%2Faccount&error=failed")
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Đăng nhập")
  await page.getByRole("link", { name: "English" }).click()
  await expect(page).toHaveURL("/login?redirect=%2Faccount&error=failed")
})

test("the switch follows a navigation in the browser", async ({ page }) => {
  await page.goto("/vi/projects")
  await signInVietnamese(page, "an")
  await expect(page.getByRole("button", { name: "Đăng xuất" })).toBeEnabled()
  await page.getByRole("link", { name: "Người phụ trách" }).click()
  await expect(page).toHaveURL("/vi/projects?sort=owner")
  await page.getByRole("link", { name: "English" }).click()
  await expect(page).toHaveURL("/projects?sort=owner")
})

test("sign-in and sign-out keep the language", async ({ page }) => {
  await page.goto("/vi/account")
  await expect(page).toHaveURL("/vi/login?redirect=%2Fvi%2Faccount")
  await signInVietnamese(page, "lan")
  await expect(page).toHaveURL("/vi/account")
  await page.getByRole("button", { name: "Đăng xuất" }).click()
  await expect(page).toHaveURL("/vi/login")

  await signInVietnamese(page, "lan")
  await expect(page).toHaveURL(/\/vi\/?$/)
})

test("a switch on the sign-in page also changes the next page", async ({
  page,
}) => {
  await page.goto("/vi/account")
  await page.getByRole("link", { name: "English" }).click()
  await expect(page).toHaveURL(/^[^?]*\/login\?/)
  await signIn(page, "lan")
  await expect(page).toHaveURL("/account")
})

test("a session that ends in the background keeps the language", async ({
  page,
  context,
}) => {
  await page.clock.install()
  await page.goto("/vi/account")
  await signInVietnamese(page, "lan")
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("lan")
  await context.clearCookies()
  await page.clock.fastForward(31_000)
  await page.evaluate(() => window.dispatchEvent(new Event("visibilitychange")))
  await expect(page).toHaveURL("/vi/login", { timeout: 3000 })
})

test("a session that the API refuses keeps the language", async ({ page }) => {
  await page.goto("/vi/account")
  await signInVietnamese(page, "blocked")
  await expect(page).toHaveURL(/\/vi\/login$/)
})

for (const [name, redirect, url] of [
  [
    "Vietnamese",
    "/vi/account",
    "/vi/login?error=failed&redirect=%2Fvi%2Faccount",
  ],
  ["another site", "//evil.test/vi/x", "/login?error=failed&redirect=%2F"],
  ["a hidden other site", "/.//evil.test", "/login?error=failed&redirect=%2F"],
] as const) {
  test(`a sign-in that cannot start returns to ${name}`, async ({ page }) => {
    await page.goto(
      `/auth/start?${new URLSearchParams({ provider: "nope", redirect }).toString()}`
    )
    await expect(page).toHaveURL(url)
    await expect(page.getByRole("alert")).toBeVisible()
  })
}

for (const redirect of ["/vi//evil.test/x", "/vi/.//evil.test"]) {
  test(`a sign-in with ${redirect} stays on this site`, async ({
    page,
    baseURL,
  }) => {
    const left: string[] = []
    page.on("request", (request) => {
      if (!request.url().startsWith(`${baseURL}/`)) left.push(request.url())
    })
    await page.goto(`/login?${new URLSearchParams({ redirect }).toString()}`)
    await signIn(page, "lan")
    await expect(page).toHaveURL("/")
    expect(left).toEqual([])
  })
}

test("parallel requests never mix languages", async ({ request }) => {
  const pages = await Promise.all(
    Array.from({ length: 60 }, async (_, index) => {
      const lang = index % 2 === 0 ? "en" : "vi"
      const response = await request.get(lang === "en" ? "/" : "/vi/")
      return { lang, html: await response.text() }
    })
  )
  for (const { lang, html } of pages) {
    expect(html).toContain(`<html lang="${lang}"`)
    expect(html.includes("Project ready!")).toBe(lang === "en")
    expect(html.includes("Dự án đã sẵn sàng!")).toBe(lang === "vi")
  }
})
