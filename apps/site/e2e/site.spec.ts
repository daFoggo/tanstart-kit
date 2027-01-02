import { readFileSync, readdirSync } from "node:fs"

import { expect, test } from "@playwright/test"
import type { Locator, Page, Route } from "@playwright/test"

import { findTooWide, setLargeText } from "../../web/e2e/helpers/large-text"
import { readGuides } from "../guides"
import { replaceFiles } from "./helpers/deploy"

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

const guidePaths = readdirSync("../../docs")
  .filter((file) => file.endsWith(".md"))
  .map((file) => `/docs/${file.replace(/(README)?\.md$/, "")}`)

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
  const sidebar = page.getByRole("navigation", { name: "Guides and examples" })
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
  const [init, folder, ...steps] = copied.split(/\r?\n/)
  expect([init, folder]).toEqual(["git init my-app", "cd my-app"])
  const guide = readFileSync("../../docs/start-a-project.md", "utf8")
  expect(steps).toHaveLength(5)
  expect(steps.filter((step) => !guide.includes(step))).toEqual([])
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
  ["/docs/README/", "Page not found"],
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
    const same = new Set([
      "Ctrl K",
      "⌘ K",
      "Menu",
      "Tiếng Việt",
      "VI",
      "tanstart-kit",
    ])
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

for (const width of [320, 390]) {
  for (const language of ["", "/vi"]) {
    for (const path of ["/", "/nope", ...guidePaths]) {
      const address = `${language}${path}`
      test(`${address} fits into ${width} with text at 200%`, async ({
        page,
      }) => {
        await page.setViewportSize({ width, height: 800 })
        await setLargeText(page)
        await page.goto(address)
        await expect(page.getByRole("heading", { level: 1 })).toBeVisible()
        expect(await findTooWide(page)).toEqual([])
      })
    }

    test(`the menu and the search${language} fit into ${width} with text at 200%`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 800 })
      await setLargeText(page)
      await page.goto(`${language}/docs/auth`)
      await page.getByRole("button", { name: "Menu", exact: true }).click()
      await expect(page.getByRole("dialog")).toBeVisible()
      await expect.poll(() => findTooWide(page)).toEqual([])
      await page.keyboard.press("Escape")
      await page
        .getByRole("button", { name: language ? label.vi : label.en })
        .click()
      await page.getByRole("combobox").fill("session")
      await expect.poll(() => findTooWide(page)).toEqual([])
    })
  }
}

test("a heading reached by a link is below the header with text at 200%", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 800 })
  await setLargeText(page)
  await page.goto("/docs/auth#keycloak")
  const heading = page.getByRole("heading", { name: "Keycloak", exact: true })
  await expect.poll(() => isBelowHeader(heading)).toBe(true)
})

test("Ctrl+Shift+K stays with the browser", async ({ page }) => {
  await page.goto("/")
  await hydrated(page)
  const isTaken = await page.evaluate(
    () =>
      !document.dispatchEvent(
        new KeyboardEvent("keydown", {
          key: "K",
          ctrlKey: true,
          shiftKey: true,
          cancelable: true,
        })
      )
  )
  expect(isTaken).toBe(false)
  await expect(page.getByRole("dialog")).toHaveCount(0)
})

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

test("the theme is also kept under an address that the site does not know", async ({
  page,
  baseURL,
}) => {
  await page.goto(`${baseURL}/docs/auth`.replace("localhost", "127.0.0.1"))
  await hydrated(page)
  await page.getByRole("button", { name: "Dark" }).click()
  await expect
    .poll(async () => (await page.context().cookies()).length)
    .toBeGreaterThan(0)
  await page.reload()
  await expect(page.locator("html")).toHaveClass("dark")
})

test("only the sidebar says which page is open, and the contents say which heading", async ({
  page,
}) => {
  await page.goto("/docs/operations#error-log")
  await hydrated(page)
  await expect(page.locator("[aria-current=page]")).toHaveText(["Operations"])
  const headings = page.locator("[aria-current=location]")
  await expect(headings.first()).toHaveText("Error log")
  expect(new Set(await headings.allTextContents()).size).toBe(1)
})

for (const [asked, id] of [
  ["Error log", "error-log"],
  ["Operations", ""],
] as const) {
  for (const from of [id || "docker-image", ""]) {
    test(`search goes to "${asked}" of the guide that is open at #${from}`, async ({
      page,
    }) => {
      await page.goto(`/docs/operations#${from}`)
      await hydrated(page)
      await page.evaluate(() => {
        scrollTo(0, document.body.scrollHeight)
      })
      await page.keyboard.press("Control+k")
      if (id) await page.getByRole("combobox").fill(asked)
      await page.getByRole("option", { name: asked }).first().click()
      await expect(page.getByRole("dialog")).toBeHidden()
      const target = page.locator(id ? `#${id}` : "h1")
      await expect(target).toBeFocused()
      await expect.poll(() => isBelowHeader(target)).toBe(true)
    })
  }
}

test("Ctrl and a click on a heading leaves this page where it is", async ({
  page,
}) => {
  await page.goto("/docs/operations")
  await hydrated(page)
  const contents = page.getByRole("navigation", { name: "On this page" })
  const opened = page.context().waitForEvent("page")
  await contents
    .getByRole("link", { name: "Updates" })
    .click({ modifiers: ["ControlOrMeta"] })
  await opened
  expect(await page.evaluate(() => scrollY)).toBe(0)
})

test("search waits for its texts once, and stays shut after the person went on", async ({
  page,
}) => {
  await page.goto("/docs/auth")
  await hydrated(page)
  const held: Route[] = []
  await page.route(/guide-parts/, (route) => {
    held.push(route)
  })
  const button = page.getByRole("button", { name: label.en })
  await page.keyboard.press("Control+K")
  await expect(button).toHaveAttribute("aria-busy", "true")
  await page.keyboard.press("Control+k")
  await page
    .getByRole("navigation", { name: "Guides and examples" })
    .getByRole("link", { name: "Redis" })
    .click()
  await expect(page).toHaveURL("/docs/redis")
  expect(held).toHaveLength(1)
  await held[0]?.continue()
  await expect(button).toHaveAttribute("aria-busy", "false")
  await expect(page.getByRole("dialog")).toBeHidden()
  await page.keyboard.press("Control+k")
  await page.getByRole("combobox").fill("old")
  await page.keyboard.press("Escape")
  await expect(page.getByRole("dialog")).toBeHidden()
  await page.keyboard.press("Control+k")
  await expect(page.getByRole("combobox")).toHaveValue("")
})

test("after a deployment, another try opens a guide and the search", async ({
  page,
}) => {
  await page.goto("/docs/auth")
  await hydrated(page)
  await replaceFiles(page)
  await page
    .getByRole("navigation", { name: "Guides and examples" })
    .getByRole("link", { name: "Redis" })
    .click()
  const title = page.getByRole("heading", { level: 1 })
  await expect(title).toHaveText("The service is unavailable")
  await page.getByRole("link", { name: "Try again" }).click()
  await expect(title).toHaveText("Redis")
  await expect(page).toHaveURL("/docs/redis")

  await hydrated(page)
  await replaceFiles(page)
  const button = page.getByRole("button", { name: label.en })
  await button.click()
  const alert = page.getByRole("banner").getByRole("alert")
  await expect(alert).toBeVisible()
  await button.click()
  await expect(alert).toHaveCount(0)
  await hydrated(page)
  await button.click()
  await expect(page.getByRole("combobox")).toBeVisible()
})

test("after a deployment, a search that fails late leaves the next page alone", async ({
  page,
}) => {
  await page.goto("/docs/auth")
  await hydrated(page)
  await page
    .getByRole("navigation", { name: "Guides and examples" })
    .getByRole("link", { name: "Redis" })
    .click()
  await expect(page).toHaveURL("/docs/redis")
  const files = await replaceFiles(page)
  const button = page.getByRole("button", { name: label.en })
  await button.click()
  await expect(page.getByRole("banner").getByRole("alert")).toBeVisible()
  const release = files.hold()
  await button.click()
  await expect(button).toHaveAttribute("aria-busy", "true")
  await page.goBack()
  await expect(page).toHaveURL("/docs/auth")
  const answered = page.waitForResponse("**/assets/*.js")
  release()
  await answered
  await files.expectNoReload()
})

for (const width of [320, 390, 1280]) {
  test(`a search and a theme that fail do not break the header at ${width}`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 800 })
    await page.goto("/vi/docs/auth")
    const button = page.getByRole("button", { name: label.vi })
    await expect(button).toBeEnabled()
    const before = await button.boundingBox()
    await page.route(/guide-parts/, (route) => route.abort())
    await button.click()
    const alerts = page.getByRole("banner").getByRole("alert")
    await expect(alerts).toBeInViewport({ ratio: 1 })
    expect(await button.boundingBox()).toEqual(before)
    if (width > 768) {
      await page.route(/_serverFn/, (route) => route.abort())
      await page.getByRole("button", { name: "Tối" }).click()
      await expect(alerts).toHaveCount(2)
      await expect(alerts.last()).toBeInViewport({ ratio: 1 })
    }
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth)
    ).toBe(width)
    await page.screenshot({ path: `test-results/failed-${width}.png` })
  })
}

test("copying that fails is said on the page, in its language", async ({
  page,
}) => {
  await page.goto("/vi/docs/add-a-feature")
  await expect(page.getByRole("button", { name: label.vi })).toBeEnabled()
  await page.evaluate(() => {
    navigator.clipboard.writeText = () => Promise.reject(new Error("no"))
  })
  const button = page.getByRole("button", { name: "Sao chép đoạn mã" }).first()
  expect(
    await button.evaluate((element) => element.closest("[lang]")?.outerHTML)
  ).toMatch(/^<div lang="vi"/)
  await button.click()
  await page.mouse.move(0, 0)
  await expect(page.getByText("Không sao chép được.")).toBeInViewport({
    ratio: 1,
  })
})

test("empty lines of code are copied by a selection too", async ({ page }) => {
  await page.goto("/docs/add-a-feature")
  const code = await page.evaluate(() => {
    const block = [...document.querySelectorAll("pre")].find((pre) =>
      [...pre.querySelectorAll("[data-slot=code-block-line]")].some(
        (line) => line.textContent.trim() === ""
      )
    )
    if (block) getSelection()?.selectAllChildren(block)
    return getSelection()?.toString()
  })
  expect(code).toMatch(/\S\s*\n\s*\n\s*\S/)
})
