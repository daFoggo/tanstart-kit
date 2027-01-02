import { expect, test } from "@playwright/test"
import type { Page } from "@playwright/test"

import { recordProblems } from "./helpers/problems"
import { signIn, signOut, vietnamese } from "./helpers/sign-in"

const signInVietnamese = (page: Page, name: string) =>
  signIn(page, name, "password", vietnamese)

for (const [path, lang, text] of [
  ["/", "en", "A starting point for apps built with TanStack Start."],
  ["/vi/", "vi", "Điểm khởi đầu cho ứng dụng dùng TanStack Start."],
] as const) {
  test(`${path} is a page in ${lang}`, async ({ page }) => {
    const problems = recordProblems(page)
    const response = await page.goto(path, { waitUntil: "networkidle" })
    expect(await response?.text()).toContain(`${text}</p>`)
    await expect(page.locator("html")).toHaveAttribute("lang", lang)
    await expect(page.getByText(text)).toBeVisible()
    await expect(page).toHaveTitle("TanStack Start Starter")
    expect(problems).toEqual([])
  })
}

test("each page has its own title in the tab", async ({ page }) => {
  await page.goto("/login?redirect=/dashboard/probe")
  await expect(page).toHaveTitle("Sign in")
  await signIn(page, "lan")
  await expect(page).toHaveTitle("Probe")
  await page.goto("/dashboard/")
  await expect(page).toHaveTitle("Overview")
  await page.goto("/dashboard/vi/")
  await expect(page).toHaveTitle("Tổng quan")
})

test("the switch keeps the path and the search string", async ({ page }) => {
  await page.goto("/login?redirect=%2Fdashboard%2Fprobe&error=failed")
  await page.getByRole("link", { name: "Tiếng Việt" }).click()
  await expect(page).toHaveURL(
    "/vi/login?redirect=%2Fdashboard%2Fprobe&error=failed"
  )
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Đăng nhập")
  await page.getByRole("link", { name: "English" }).click()
  await expect(page).toHaveURL(
    "/login?redirect=%2Fdashboard%2Fprobe&error=failed"
  )
})

test("the switch keeps the heading in the address", async ({ page }) => {
  await page.goto("/login#content")
  await expect(page.getByRole("link", { name: "Tiếng Việt" })).toHaveAttribute(
    "href",
    "/vi/login#content"
  )
})

test("the switch follows a navigation in the browser", async ({ page }) => {
  await page.goto("/vi/", { waitUntil: "networkidle" })
  await page.getByRole("link", { name: "Đăng nhập" }).click()
  await expect(page).toHaveURL("/vi/login")
  await page.getByRole("link", { name: "English" }).click()
  await expect(page).toHaveURL("/login")
})

test("sign-in and sign-out keep the language", async ({ page }) => {
  await page.goto("/dashboard/vi/probe")
  await expect(page).toHaveURL("/vi/login?redirect=%2Fdashboard%2Fvi%2Fprobe")
  await signInVietnamese(page, "lan")
  await expect(page).toHaveURL("/dashboard/vi/probe")
  await signOut(page, /^Menu tài khoản/, "Đăng xuất")
  await expect(page).toHaveURL("/vi/login")

  await signInVietnamese(page, "lan")
  await expect(page).toHaveURL(/\/dashboard\/vi\/?$/)
})

test("a switch on the sign-in page also changes the next page", async ({
  page,
}) => {
  await page.goto("/dashboard/vi/probe")
  await page.getByRole("link", { name: "English" }).click()
  await expect(page).toHaveURL(/^[^?]*\/login\?/)
  await signIn(page, "lan")
  await expect(page).toHaveURL("/dashboard/probe")
})

test("a session that ends in the background keeps the language", async ({
  page,
  context,
}) => {
  await page.clock.install()
  await page.goto("/dashboard/vi/probe")
  await signInVietnamese(page, "lan")
  await expect(page.getByRole("main")).toContainText("lan@")
  await context.clearCookies()
  await page.clock.fastForward(31_000)
  await page.evaluate(() => window.dispatchEvent(new Event("visibilitychange")))
  await expect(page).toHaveURL(/\/vi\/login/)
})

test("a session that the API refuses keeps the language", async ({ page }) => {
  await page.goto("/dashboard/vi/probe")
  await signInVietnamese(page, "blocked")
  await expect(page).toHaveURL(
    "/vi/login?redirect=%2Fdashboard%2Fvi%2Fprobe&error=ended"
  )
})

for (const [name, redirect, url] of [
  [
    "Vietnamese",
    "/dashboard/vi/probe",
    "/vi/login?error=failed&redirect=%2Fdashboard%2Fvi%2Fprobe",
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
    expect(
      html.includes("A starting point for apps built with TanStack Start.")
    ).toBe(lang === "en")
    expect(
      html.includes("Điểm khởi đầu cho ứng dụng dùng TanStack Start.")
    ).toBe(lang === "vi")
  }
})

test("an address that starts with two slashes stays on the site", async ({
  request,
  baseURL,
}) => {
  const response = await request.get(`${baseURL}//login`, { maxRedirects: 0 })
  expect(response.status()).toBe(308)
  expect(response.headers().location).toBe(`${baseURL}/login`)
})
