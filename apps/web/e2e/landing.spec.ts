import { expect, test } from "@playwright/test"

import { holdRequests } from "./helpers/hold-requests"
import { recordProblems } from "./helpers/problems"
import { signIn } from "./helpers/sign-in"

test("a guest signs in from the landing page and arrives on the dashboard", async ({
  page,
}) => {
  const problems = recordProblems(page)
  await page.goto("/", { waitUntil: "networkidle" })
  await expect(page.getByRole("button", { name: "Sign out" })).toHaveCount(0)
  await page.getByRole("link", { name: "Sign in" }).click()
  await expect(page.getByRole("heading", { level: 1 })).toBeFocused()
  await signIn(page, "lan")
  await expect(page).toHaveURL(/\/dashboard\/?$/)
  expect(problems).toEqual([])
})

test("a signed-in visitor opens the dashboard or signs out", async ({
  page,
}) => {
  await page.goto("/login?redirect=/")
  await signIn(page, "lan")
  await expect(page.getByText("You are signed in as lan")).toBeVisible()
  await expect(page.getByRole("link", { name: "Sign in" })).toHaveCount(0)
  await expect(
    page.getByRole("link", { name: "Open dashboard" })
  ).toHaveAttribute("href", "/dashboard")
  const response = await page.reload()
  expect(response?.headers()["cache-control"]).toBe("private, no-store")
  const release = await holdRequests(page, "**/_serverFn/**")
  const leave = page.getByRole("button", { name: "Sign out" })
  await expect(leave).toHaveCSS("cursor", "pointer")
  await leave.click()
  await expect(leave.locator("[data-slot=spinner]")).toBeVisible()
  await expect(leave).not.toHaveCSS("cursor", "pointer")
  release()
  await expect(page).toHaveURL("/login")
})

test("the sign-in page goes back home and shows no demo account", async ({
  page,
}) => {
  await page.goto("/login")
  await expect(page.getByText("example.test")).toHaveCount(0)
  await page.getByRole("link", { name: "Home" }).click()
  await expect(page).toHaveURL("/")
})

test("a wrong email says so when the field is left, and the password can be read", async ({
  page,
}) => {
  await page.goto("/login", { waitUntil: "networkidle" })
  const email = page.getByLabel("Email")
  const password = page.getByLabel("Password", { exact: true })
  await email.focus()
  await password.focus()
  await expect(email).toHaveAttribute("aria-invalid", "false")
  await email.fill("abc")
  await password.fill("secret")
  await expect(email).toHaveAccessibleDescription("Enter a valid email address")
  await page.getByRole("button", { name: "Show password" }).click()
  await expect(password).toHaveAttribute("type", "text")
  await page.getByRole("button", { name: "Hide password" }).click()
  await expect(password).toHaveAttribute("type", "password")
})

test("the name on the landing takes one line on a phone", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 })
  await page.goto("/")
  const heading = page.getByRole("heading", { level: 1 })
  const lines = await heading.evaluate(
    (element) =>
      element.clientHeight / parseFloat(getComputedStyle(element).lineHeight)
  )
  expect(lines).toBeCloseTo(1)
})

for (const width of [320, 1280]) {
  for (const path of ["/", "/vi/", "/login", "/vi/login"]) {
    test(`${path} fits one view at ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 640 })
      await page.goto(path)
      const overflow = await page.evaluate(() => {
        const { scrollWidth, scrollHeight } = document.documentElement
        return [scrollWidth - innerWidth, scrollHeight - innerHeight]
      })
      expect(overflow).toEqual([0, 0])
    })
  }
}
