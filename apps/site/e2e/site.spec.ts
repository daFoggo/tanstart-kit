import { expect, test } from "@playwright/test"
import type { Locator, Page } from "@playwright/test"

import { readGuides } from "../guides"

const label = { en: "Search the guides", vi: "Tìm trong hướng dẫn" }

function recordProblems(page: Page) {
  const problems: string[] = []
  page.on("pageerror", (error) => problems.push(error.message))
  page.on("console", (message) => {
    if (["error", "warning"].includes(message.type())) {
      problems.push(message.text())
    }
  })
  return problems
}

async function setLargeText(page: Page) {
  const devtools = await page.context().newCDPSession(page)
  await devtools.send("Page.enable")
  await devtools.send("Page.setFontSizes", {
    fontSizes: { standard: 32, fixed: 26 },
  })
}

const hydrated = (page: Page) =>
  expect(page.getByRole("button", { name: label.en })).toBeEnabled()

const isBelowHeader = (heading: Locator) =>
  heading.evaluate((element) => {
    const { top } = element.getBoundingClientRect()
    const header = document.querySelector("header")?.getBoundingClientRect()
    return !!header && top >= header.bottom && top < innerHeight / 2
  })

const all = (html: string, pattern: RegExp) =>
  [...html.matchAll(pattern)].map(([, found = ""]) => found)

const guides = await readGuides()
const pathOf = (name: string) => (name === "README" ? "/docs" : `/docs/${name}`)

for (const { name, title } of guides) {
  test(`${name} opens without a problem`, async ({ page }) => {
    const problems = recordProblems(page)
    await page.goto(pathOf(name))
    await hydrated(page)
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(title)
    expect(problems).toEqual([])
  })
}

test("every link inside the site leads somewhere", async ({ request }) => {
  const open = async (path: string) => {
    const response = await request.get(path)
    return [path, response.status(), await response.text()] as const
  }
  const pages = await Promise.all(
    ["/", "/vi", ...guides.map(({ name }) => pathOf(name))].map(open)
  )
  const links = new Set(
    pages.flatMap(([, , html]) => all(html, /<a [^>]*?href="(\/[^"]*)"/g))
  )
  expect(links.size).toBeGreaterThan(50)
  const broken = await Promise.all(
    [...links].map(async (link) => {
      const [path = "", id] = link.split("#")
      const [, status, html] = await open(path)
      const isThere =
        id === undefined || all(html, / id="([^"]*)"/g).includes(id)
      return status === 200 && isThere ? [] : [link]
    })
  )
  expect(broken.flat()).toEqual([])
})

test("search by keyboard opens a section and puts the focus on its heading", async ({
  page,
}) => {
  await page.goto("/")
  await hydrated(page)
  await page.keyboard.press("Control+k")
  const box = page.getByRole("combobox")
  await expect(box).toBeFocused()
  await box.fill("Require a role")
  const options = page.getByRole("option")
  await expect(options.first()).toContainText("Require a role")
  await expect(options.first()).toHaveAttribute("aria-selected", "true")
  await page.keyboard.press("ArrowDown")
  await expect(options.nth(1)).toHaveAttribute("aria-selected", "true")
  await page.keyboard.press("ArrowUp")
  await page.keyboard.press("Enter")
  await expect(page).toHaveURL("/docs/auth#require-a-role")
  const heading = page.getByRole("heading", { name: "Require a role" })
  await expect(heading).toBeFocused()
  await expect
    .poll(() => isBelowHeader(page.locator("#require-a-role")))
    .toBe(true)
})

test("search opens a guide on its title, says when nothing fits, and Escape gives the focus back", async ({
  page,
}) => {
  await page.goto("/docs/auth")
  await hydrated(page)
  const button = page.getByRole("button", { name: label.en })
  await button.click()
  await page.getByRole("combobox").fill("zzzz")
  await expect(page.getByText("Nothing found for “zzzz”.")).toBeVisible()
  await page.keyboard.press("Escape")
  await expect(page.getByRole("dialog")).toBeHidden()
  await expect(button).toBeFocused()

  await button.click()
  await page.getByRole("combobox").fill("")
  await page.getByRole("option", { name: "Redis", exact: true }).click()
  await expect(page).toHaveURL("/docs/redis")
  await expect(page.getByRole("heading", { level: 1 })).toBeFocused()
})

test("a link to a heading works from outside, from the contents and from the same page twice", async ({
  page,
}) => {
  await page.goto("/docs/operations#docker-image")
  await hydrated(page)
  await expect(page.locator("#docker-image")).toBeFocused()
  await expect
    .poll(() => isBelowHeader(page.locator("#docker-image")))
    .toBe(true)
  const contents = page.getByRole("navigation", { name: "On this page" })
  await contents.getByRole("link", { name: "Error log" }).click()
  await expect(page.locator("#error-log")).toBeFocused()
  await expect.poll(() => isBelowHeader(page.locator("#error-log"))).toBe(true)
  await page.evaluate(() => {
    scrollTo(0, 0)
  })
  await contents.getByRole("link", { name: "Error log" }).click()
  await expect(page.locator("#error-log")).toBeFocused()
  await expect.poll(() => isBelowHeader(page.locator("#error-log"))).toBe(true)
})

test("the sidebar and the next guide move the focus to the new title", async ({
  page,
}) => {
  await page.goto("/docs/auth")
  await hydrated(page)
  const sidebar = page.getByRole("navigation", { name: "Guides" })
  await expect(
    sidebar.getByRole("link", { name: "Sign-in", exact: true })
  ).toHaveAttribute("aria-current", "page")
  await sidebar.getByRole("link", { name: "Testing" }).click()
  const title = page.getByRole("heading", { level: 1 })
  await expect(title).toHaveText("Testing")
  await expect(title).toBeFocused()
  await page.getByRole("link", { name: "Next: Operations" }).click()
  await expect(title).toHaveText("Operations")
  await expect(title).toBeFocused()
  await expect.poll(() => page.evaluate(() => scrollY)).toBe(0)
})

test("the skip link leads past the sidebar", async ({ page }) => {
  await page.goto("/docs/auth")
  await hydrated(page)
  await page.keyboard.press("Tab")
  const skip = page.getByRole("link", { name: "Skip to the content" })
  await expect(skip).toBeFocused()
  await page.keyboard.press("Enter")
  await expect(page.getByRole("main")).toBeFocused()
})

test("the copy button copies the commands and says so", async ({
  page,
  context,
}) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"])
  await page.goto("/")
  await hydrated(page)
  await page.getByRole("button", { name: "Copy the code" }).click()
  await expect(page.getByText("Copied")).toBeAttached()
  const copied = await page.evaluate(() => navigator.clipboard.readText())
  expect(copied.split(/\r?\n/)).toEqual([
    expect.stringMatching(/^git clone /),
    "pnpm -C my-app install",
    "pnpm -C my-app reset-project",
  ])
})

test("the menu of a phone opens a guide and closes", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto("/docs/auth")
  await hydrated(page)
  const menu = page.getByRole("button", { name: "Menu", exact: true })
  await menu.click()
  await page.keyboard.press("Escape")
  await expect(menu).toBeFocused()
  await menu.click()
  await page.getByRole("dialog").getByRole("link", { name: "Redis" }).click()
  await expect(page.getByRole("dialog")).toBeHidden()
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Redis")
  await expect(page.getByRole("heading", { level: 1 })).toBeFocused()
})

for (const [path, title] of [
  ["/docs/nope", "Page not found"],
  ["/docs/README", "Page not found"],
  ["/docs/constructor", "Page not found"],
  ["/vi/nope", "Không tìm thấy trang"],
] as const) {
  test(`${path} is a 404 inside the shell`, async ({ page }) => {
    const response = await page.goto(path)
    expect(response?.status()).toBe(404)
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(title)
    await expect(page.getByRole("banner")).toBeVisible()
  })
}

const namesOutsideGuide = (page: Page) =>
  page.evaluate(() => {
    const names = [...document.body.querySelectorAll("*")].flatMap((element) =>
      element.closest("body [lang=en], script, style")
        ? []
        : [
            element.ariaLabel,
            element.getAttribute("title"),
            element.getAttribute("placeholder"),
            element.childElementCount === 0 ? element.textContent : "",
          ]
    )
    return [...new Set(names.map((name) => name?.trim()).filter(Boolean))]
  })

for (const path of ["/", "/docs/auth", "/docs/nope"]) {
  test(`the Vietnamese frame of ${path} says nothing in English`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 })
    const openSearch = async (address: string, name: string) => {
      await page.goto(address)
      const button = page.getByRole("button", { name })
      await expect(button).toBeEnabled()
      await button.click()
      await expect(page.getByRole("combobox")).toBeVisible()
      return namesOutsideGuide(page)
    }
    const english = await openSearch(path, label.en)
    const vietnamese = await openSearch(`/vi${path}`, label.vi)
    expect(english).toContain("Search the guides")
    expect(vietnamese.length).toBeGreaterThan(8)
    const same = new Set(["Ctrl K", "Menu", "Tiếng Việt", "VI", "tanstart-kit"])
    expect(
      vietnamese.filter(
        (name = "") => english.includes(name) && !same.has(name)
      )
    ).toEqual([])
  })
}

for (const [width, isLarge] of [
  [320, false],
  [640, true],
  [1280, true],
  [1440, false],
] as const) {
  for (const path of [
    "/",
    "/vi",
    "/docs",
    "/docs/auth",
    "/vi/docs/operations",
    "/docs/ui",
    "/docs/nope",
  ]) {
    test(`${path} fits into ${width}${isLarge ? " with text at 200%" : ""}`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 800 })
      if (isLarge) await setLargeText(page)
      await page.goto(path)
      const tooWide = await page.evaluate(() => [
        document.documentElement.scrollWidth - innerWidth,
        ...[
          ...document.querySelectorAll("header *, main :is(h1, h2, h3, p, a)"),
        ]
          .filter((element) => {
            const { right, width: size } = element.getBoundingClientRect()
            return (
              size > 1 &&
              right > innerWidth + 1 &&
              !element.closest("[data-slot=table-container], pre")
            )
          })
          .map((element) => element.outerHTML.slice(0, 120)),
      ])
      expect(tooWide).toEqual([0])
    })
  }
}

test("search engines get one address for each text", async ({
  page,
  baseURL,
  request,
}) => {
  const links = (rel: string) =>
    page
      .locator(`link[rel=${rel}]`)
      .evaluateAll((found) => found.map((link) => link.getAttribute("href")))
  await page.goto("/vi")
  expect(await links("canonical")).toEqual([expect.stringMatching(/\/vi\/?$/)])
  expect(await links("alternate")).toHaveLength(3)
  await page.goto("/vi/docs/auth")
  expect(await links("canonical")).toEqual([`${baseURL}/docs/auth`])
  expect(await links("alternate")).toEqual([])
  await expect(page.locator("article")).toHaveAttribute("lang", "en")
  await expect(page.locator("meta[name=description]")).toHaveAttribute(
    "content",
    /sign-in provider/
  )

  const robots = await (await request.get("/robots.txt")).text()
  expect(robots).toContain(`${baseURL}/sitemap.xml`)
  const sitemap = await (await request.get("/sitemap.xml")).text()
  const places = [...sitemap.matchAll(/<loc>(.*?)<\/loc>/g)].map(
    ([, place = ""]) => place
  )
  expect(places).toHaveLength(guides.length + 2)
  const answers = await Promise.all(places.map((place) => request.get(place)))
  expect(answers.filter((answer) => !answer.ok())).toEqual([])
})

test("the theme is kept, so the server accepts a write from its own address", async ({
  page,
}) => {
  await page.goto("/docs/auth")
  await hydrated(page)
  await page.getByRole("button", { name: "Dark" }).click()
  await expect(page.locator("html")).toHaveClass("dark")
  await expect
    .poll(async () => (await page.context().cookies()).length)
    .toBeGreaterThan(0)
  await page.reload()
  await expect(page.locator("html")).toHaveClass("dark")
})

test("a page loads no text and no description of another guide", async ({
  page,
}) => {
  const scripts: Promise<string>[] = []
  page.on("response", (response) => {
    if (response.url().endsWith(".js")) scripts.push(response.text())
  })
  await page.goto("/docs/auth", { waitUntil: "networkidle" })
  const sent = `${(await Promise.all(scripts)).join("")}${await page.content()}`
  expect(scripts.length).toBeGreaterThan(3)
  const others = guides.filter(({ name }) => name !== "auth")
  expect(others.filter(({ title }) => !sent.includes(title))).toEqual([])
  const texts = [
    ...others.map(({ description }) => description),
    ...others.flatMap(({ contents }) => contents.map(({ title }) => title)),
  ].filter(
    (text) => text.length > 20 && !guides.some(({ title }) => title === text)
  )
  expect(texts.length).toBeGreaterThan(30)
  expect(texts.filter((text) => sent.includes(text))).toEqual([])
})
