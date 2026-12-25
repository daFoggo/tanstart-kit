import { expect, test } from "@playwright/test"

import { holdScripts } from "./helpers/hold-requests"
import { recordProblems } from "./helpers/problems"
import { signIn } from "./helpers/sign-in"

test("shows a refused permission, and the way home", async ({ page }) => {
  await page.goto("/login?redirect=/account")
  await signIn(page, "forbidden")
  const heading = page.getByRole("heading", { level: 1 })
  await expect(heading).toHaveText("You do not have access")

  const response = await page.goto("/account")
  expect(response?.status()).toBe(403)
  expect(await response?.text()).toContain("You do not have access")
  await expect(page.getByRole("button", { name: "Try again" })).toHaveCount(0)
  await expect(page.getByRole("button", { name: "Sign out" })).toBeVisible()

  await page.getByRole("link", { name: "Go to the home page" }).click()
  await expect(page).toHaveURL("/")
  await expect(heading).toHaveText("Project ready!")
})

test("offers another try when the backend is down", async ({ page }) => {
  await page.goto("/login?redirect=/account")
  await signIn(page, "down")
  await expect(page.getByRole("button", { name: "Try again" })).toBeVisible()

  const response = await page.goto("/account")
  expect(response?.status()).toBe(500)
  await expect(page.getByRole("button", { name: "Try again" })).toBeVisible()
})

const languages = [
  {
    path: "",
    lang: "en",
    unavailable: "The service is unavailable",
    retry: "Try again",
    missing: "Page not found",
    home: "Go to the home page",
    labels: undefined,
  },
  {
    path: "/vi",
    lang: "vi",
    unavailable: "Dịch vụ tạm thời không hoạt động",
    retry: "Thử lại",
    missing: "Không tìm thấy trang",
    home: "Về trang chủ",
    labels: { email: "Email", password: "Mật khẩu", submit: "Đăng nhập" },
  },
]
for (const text of languages) {
  const name = text.path || "/"

  test(`${name}: an unavailable service works again after another try`, async ({
    page,
  }) => {
    await page.goto(`${text.path}/login?redirect=${text.path}/account`)
    const answer = page.waitForResponse(`**${text.path}/account`)
    const user = `busy-${Date.now()}`
    await signIn(page, user, "password", text.labels)
    expect((await answer).status()).toBe(503)
    const heading = page.getByRole("heading", { level: 1 })
    await expect(heading).toHaveText(text.unavailable)

    await page.getByRole("button", { name: text.retry }).click()
    await expect(page.getByRole("main")).toContainText(`${user}@example.test`)
  })

  test(`${name}: a missing page leads home`, async ({ page }) => {
    const response = await page.goto(`${text.path}/missing`)
    expect(response?.status()).toBe(404)
    await expect(page.locator("html")).toHaveAttribute("lang", text.lang)
    const heading = page.getByRole("heading", { level: 1 })
    await expect(heading).toHaveText(text.missing)
    await page.getByRole("link", { name: text.home }).click()
    await expect(page).toHaveURL(`${text.path}/`)
  })
}

test("a thing that the backend does not have is a missing page", async ({
  page,
}) => {
  await page.goto("/login?redirect=/account")
  const answer = page.waitForResponse("**/account")
  await signIn(page, "gone")
  expect((await answer).status()).toBe(404)
  const heading = page.getByRole("heading", { level: 1 })
  await expect(heading).toHaveText("Page not found")

  await page.getByRole("link", { name: "Go to the home page" }).click()
  await expect(heading).toHaveText("Project ready!")
  // why: Back is a navigation in the browser, the server renders nothing
  await page.goBack()
  await expect(page).toHaveURL("/account")
  await expect(heading).toHaveText("Page not found")
})

for (const [user, role, name] of [
  ["down", "button", "Try again"],
  ["forbidden", "link", "Go to the home page"],
  ["gone", "link", "Go to the home page"],
] as const) {
  test(`the browser keeps the page the server sent to ${user}@`, async ({
    page,
  }) => {
    await page.goto("/login?redirect=/account")
    await signIn(page, user)
    const control = page.getByRole(role, { name })
    await expect(control).toBeVisible()

    const problems = recordProblems(page)
    const release = await holdScripts(page)
    await page.reload({ waitUntil: "commit" })
    const sent = await control.elementHandle()
    // why: a button without its script would lose the click, a link works
    expect(await sent?.isDisabled()).toBe(role === "button")
    release()
    await expect(page.getByRole("button", { name: "Sign out" })).toBeEnabled()
    expect(await sent?.evaluate((element) => element.isConnected)).toBe(true)
    // why: Chromium reports the status of the page itself as an error
    expect(problems.filter((text) => !text.includes("status of"))).toEqual([])
  })
}
