import { expect, test } from "@playwright/test"
import type { Page } from "@playwright/test"

import { holdRequests, holdScripts } from "./helpers/hold-requests"
import { recordProblems } from "./helpers/problems"
import { openAs } from "./helpers/sign-in"

const COLORS = { light: "oklch(1 0 0)", dark: "oklch(0.145 0 0)" }

const choice = (page: Page, name: "Light" | "Dark") =>
  page.getByRole("button", { name })

const background = (page: Page) =>
  page.evaluate(() => getComputedStyle(document.body).backgroundColor)

const tokens = (page: Page) =>
  page.evaluate(() => {
    const style = getComputedStyle(document.documentElement)
    const names = new Set<string>()
    const visit = (rules: CSSRuleList) => {
      for (const rule of rules) {
        if (rule instanceof CSSStyleRule) {
          for (const name of rule.style) {
            if (name.startsWith("--")) names.add(name)
          }
        }
        if ("cssRules" in rule && rule.cssRules instanceof CSSRuleList) {
          visit(rule.cssRules)
        }
      }
    }
    for (const sheet of document.styleSheets) visit(sheet.cssRules)
    return Object.fromEntries(
      [...names].map((name) => [name, style.getPropertyValue(name)])
    )
  })

for (const os of ["light", "dark"] as const) {
  for (const theme of ["system", "light", "dark"] as const) {
    const color = COLORS[theme === "system" ? os : theme]

    test(`${theme} on a ${os} OS is right from the first frame`, async ({
      page,
      context,
      baseURL,
    }) => {
      await page.emulateMedia({ colorScheme: os })
      await context.addCookies([
        { name: "theme", value: theme, url: baseURL ?? "" },
      ])
      const problems = recordProblems(page)
      await page.addInitScript(() => {
        const frames = new Set<string>()
        Reflect.set(window, "frames_", frames)
        const sample = () => {
          if (document.body && document.styleSheets.length > 0) {
            const { backgroundColor } = getComputedStyle(document.body)
            const chosen = document.querySelector("button[aria-pressed=true]")
            const name = chosen?.getAttribute("aria-label")?.toLowerCase()
            frames.add(`${backgroundColor} ${name ?? ""}`)
          }
          requestAnimationFrame(sample)
        }
        requestAnimationFrame(sample)
      })
      await page.goto("/", { waitUntil: "networkidle" })

      const frames = await page.evaluate(() => {
        const seen: unknown = Reflect.get(window, "frames_")
        return seen instanceof Set ? [...seen].map(String) : []
      })
      expect(frames.filter((frame) => !frame.endsWith(" "))).toEqual([
        `${color} ${theme}`,
      ])
      expect(frames.every((frame) => frame.startsWith(color))).toBe(true)
      expect(problems).toEqual([])
    })
  }

  test(`system follows a ${os} OS without JavaScript`, async ({ browser }) => {
    const context = await browser.newContext({
      colorScheme: os,
      javaScriptEnabled: false,
    })
    const page = await context.newPage()
    await page.goto("/")
    expect(await background(page)).toBe(COLORS[os])
    await context.close()
  })
}

test("system follows the OS while the page is open", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "light" })
  await page.goto("/", { waitUntil: "networkidle" })
  expect(await background(page)).toBe(COLORS.light)
  await page.emulateMedia({ colorScheme: "dark" })
  await expect.poll(() => background(page)).toBe(COLORS.dark)
})

test("system on a dark OS has every color of dark", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "dark" })
  await page.goto("/", { waitUntil: "networkidle" })
  const system = await tokens(page)
  expect(Object.keys(system).length).toBeGreaterThan(30)
  await choice(page, "Dark").click()
  await expect(page.locator("html")).toHaveClass("dark")
  expect(await tokens(page)).toEqual(system)
})

test("a theme cannot be chosen before the page is ready", async ({ page }) => {
  const release = await holdScripts(page)
  await page.goto("/", { waitUntil: "commit" })
  await expect(choice(page, "Dark")).toBeDisabled()
  release()
  await choice(page, "Dark").click()
  await expect(page.locator("html")).toHaveClass("dark")
})

test("keeps the last of two quick choices for a year", async ({
  page,
  context,
}) => {
  await page.emulateMedia({ colorScheme: "light" })
  await page.goto("/", { waitUntil: "networkidle" })
  let saved = 0
  page.on("response", (response) => {
    if (response.request().method() === "POST") saved += 1
  })
  await choice(page, "Light").click()
  await choice(page, "Dark").click()
  await expect(page.locator("html")).toHaveClass("dark")
  await expect.poll(() => saved).toBe(2)

  await page.reload()
  await expect(choice(page, "Dark")).toHaveAttribute("aria-pressed", "true")
  expect(await background(page)).toBe(COLORS.dark)
  const cookie = (await context.cookies()).find(({ name }) => name === "theme")
  expect(cookie).toMatchObject({ value: "dark", httpOnly: true })
  const days = ((cookie?.expires ?? 0) - Date.now() / 1000) / 86_400
  expect(days).toBeGreaterThan(360)
})

test("two quick choices never show the first one again", async ({ page }) => {
  const release = await holdRequests(page, "**/_serverFn/**")
  await page.goto("/", { waitUntil: "networkidle" })
  const seen = await page.evaluateHandle(() => {
    const classes: string[] = []
    new MutationObserver(() => {
      classes.push(document.documentElement.className)
    }).observe(document.documentElement, { attributeFilter: ["class"] })
    return classes
  })
  const read = page.waitForResponse(async (response) => {
    const isRead = response.request().method() === "GET"
    return isRead && (await response.text()).includes("dark")
  })
  await choice(page, "Light").click()
  await choice(page, "Dark").click()
  release()
  await read
  await expect(choice(page, "Dark")).toHaveAttribute("aria-pressed", "true")
  expect(await seen.jsonValue()).toEqual(["light", "dark"])
})

test("a choice that is not saved says so", async ({ page }) => {
  await page.goto("/", { waitUntil: "networkidle" })
  await page.route("**/_serverFn/**", (route) => route.abort())
  await choice(page, "Dark").click()
  await expect(page.getByRole("alert")).toBeVisible()
})

for (const colorScheme of ["light", "dark"] as const) {
  test(`the chosen language and theme stand out in ${colorScheme}`, async ({
    page,
  }) => {
    await page.emulateMedia({ colorScheme })
    await page.goto("/")
    const [language, otherLanguage, theme, otherTheme] = await Promise.all(
      [
        page.getByRole("link", { name: "English" }),
        page.getByRole("link", { name: "Tiếng Việt" }),
        page.getByRole("button", { name: "System" }),
        choice(page, "Dark"),
      ].map((control) =>
        control.evaluate((element) => {
          const { backgroundColor } = getComputedStyle(element)
          return backgroundColor
        })
      )
    )
    expect([language, otherLanguage]).toEqual([theme, otherTheme])
    expect(theme).not.toBe(otherTheme)
  })
}

for (const colorScheme of ["light", "dark"] as const) {
  test(`an outline button with the focus has the ring in ${colorScheme}`, async ({
    page,
  }) => {
    await page.emulateMedia({ colorScheme })
    await page.goto("/")
    await page.keyboard.press("Tab")
    const link = page.getByRole("link", { name: "English" })
    await expect(link).toBeFocused()
    await expect(link).toHaveCSS("border-top-color", "oklch(0.556 0 0)")
  })
}

test("a theme chosen in the dashboard holds in web", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "light" })
  await page.setViewportSize({ width: 1280, height: 800 })
  await openAs(page, "lan", "/dashboard/probe")
  const saved = page.waitForResponse(
    (response) => response.request().method() === "POST"
  )
  await choice(page, "Dark").click()
  await saved
  await page.goto("/")
  await expect(page.locator("html")).toHaveClass("dark")
})
