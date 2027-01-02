import { readFileSync } from "node:fs"

import { expect, test } from "@playwright/test"
import type { Page } from "@playwright/test"

import { findTooWide, setLargeText } from "../../web/e2e/helpers/large-text"
import { holdRequests, holdScripts } from "../../web/e2e/helpers/hold-requests"
import { recordProblems } from "../../web/e2e/helpers/problems"
import { filesOf } from "../examples"
import { replaceFiles } from "./helpers/deploy"
import { openAs, personMenu, resetSample } from "./helpers/open-as"

const names = [
  "projects",
  "users",
  "account",
  "preferences",
  "sign-in",
  "errors",
]

const heading = (page: Page) => page.getByRole("heading", { level: 1 })
const codeTab = (page: Page) => page.getByRole("tab", { name: "Code" })
const fileTabs = (page: Page) =>
  page.getByRole("tablist", { name: "Files of this example" }).getByRole("tab")

async function createProject(page: Page, name: string) {
  await page.getByRole("button", { name: "New project" }).click()
  await page.getByRole("textbox", { name: "Name" }).fill(name)
  await page.getByRole("button", { name: "Create project" }).click()
  await expect(page.getByRole("dialog", { name: "New project" })).toHaveCount(0)
}

for (const name of names) {
  test(`${name}: a stranger sees it at once, then every whole file of it`, async ({
    page,
  }) => {
    const problems = recordProblems(page)
    await page.goto(`/examples/${name}`)
    await expect(page).toHaveURL(`/examples/${name}`)
    await expect(heading(page)).toHaveCount(1)
    await expect(page.getByRole("main")).toHaveCount(1)
    await expect(page.locator("meta[name=robots]").last()).toHaveAttribute(
      "content",
      "noindex"
    )
    await codeTab(page).click()
    const files = filesOf(name)
    await expect(fileTabs(page)).toHaveText(
      files.map((file) => file.split("/").at(-1) ?? "")
    )
    for (const [index, file] of files.entries()) {
      // oxlint-disable-next-line no-await-in-loop -- one tab after the other
      await fileTabs(page).nth(index).click()
      const code = page
        .getByRole("tabpanel", { name: file.split("/").at(-1), exact: true })
        .locator("[data-slot=code-block-code]")
      const text = readFileSync(`src/${file}`, "utf8").replaceAll(/\s/g, "")
      // oxlint-disable-next-line no-await-in-loop -- one tab after the other
      await expect
        .poll(async () =>
          ((await code.textContent()) ?? "").replaceAll(/\s/g, "")
        )
        .toBe(text)
      // oxlint-disable-next-line no-await-in-loop -- one tab after the other
      await expect(
        page.getByRole("link", { name: `Open apps/site/src/${file} on GitHub` })
      ).toHaveAttribute("href", /\/blob\/main\/apps\/site\/src\//)
    }
    expect(problems).toEqual([])
  })
}

test("the code is not sent until somebody asks for it", async ({ page }) => {
  const scripts: Promise<string>[] = []
  page.on("response", (response) => {
    if (response.url().endsWith(".js")) scripts.push(response.text())
  })
  const sent = async () => (await Promise.all(scripts)).join("")
  const source = "features/projects/server.ts"
  await page.goto("/examples/projects", { waitUntil: "networkidle" })
  expect(await sent()).not.toContain(source)
  await codeTab(page).click()
  await expect(fileTabs(page).first()).toBeVisible()
  expect(await sent()).toContain(source)
})

test("after a deployment, another try for the code loads the page again", async ({
  page,
}) => {
  await openAs(page, "admin", "/examples/account")
  await replaceFiles(page)
  await codeTab(page).click()
  await page.getByRole("button", { name: "Try again" }).click()
  await expect(codeTab(page)).toHaveAttribute("aria-selected", "false")
  await codeTab(page).click()
  await expect(fileTabs(page).first()).toBeVisible()
})

test("after a deployment, code that fails late keeps what is typed in the preview", async ({
  page,
}) => {
  await openAs(page, "admin", "/examples/preferences")
  const files = await replaceFiles(page)
  await codeTab(page).click()
  const retry = page.getByRole("button", { name: "Try again" })
  await expect(retry).toBeVisible()
  const release = files.hold()
  await retry.click()
  await expect(retry).toBeDisabled()
  await page.getByRole("tab", { name: "Preview" }).click()
  await page.getByRole("textbox").fill("Typed")
  const answered = page.waitForResponse("**/assets/*.js")
  release()
  await answered
  await files.expectNoReload()
  await expect(page.getByRole("textbox")).toHaveValue("Typed")
})

test("code that does not load says so each time, and another try keeps the focus", async ({
  page,
  context,
}) => {
  await openAs(page, "admin", "/examples/account")
  await context.setOffline(true)
  await codeTab(page).click()
  const alert = page.getByRole("alert")
  await expect(alert).toHaveText("The code did not load. Try again.")
  await alert.evaluate((element) => {
    element.dataset.first = "yes"
  })
  const retry = page.getByRole("button", { name: "Try again" })
  await retry.press("Enter")
  await expect(page.locator("[data-first]")).toHaveCount(0)
  await expect(alert).toBeVisible()
  await expect(retry).toBeFocused()

  await context.setOffline(false)
  const release = await holdRequests(page, "**/assets/*.js")
  await retry.press("Enter")
  await expect(retry).toBeDisabled()
  await expect(retry).toBeFocused()
  release()
  await expect(fileTabs(page).first()).toBeFocused()
})

test("the code cannot be asked for before the page is ready", async ({
  page,
}) => {
  await openAs(page, "admin", "/examples/account")
  const release = await holdScripts(page)
  await page.reload({ waitUntil: "commit" })
  await expect(codeTab(page)).toBeDisabled()
  release()
  await codeTab(page).click()
  await expect(fileTabs(page).first()).toBeVisible()
})

test("the variables of another app change nothing", async ({ page }) => {
  await openAs(page, "admin", "/examples/account")
  await expect(page.getByText("Email and password")).toBeVisible()
})

test("a page that needs no backend opens without a connection", async ({
  page,
}) => {
  await page.clock.install()
  await openAs(page, "admin", "/examples/account")
  await page.waitForLoadState("networkidle")
  await page.clock.fastForward(31_000)
  await page.route("**/_serverFn/**", (route) => route.abort())
  await page
    .getByRole("navigation", { name: "Guides and examples" })
    .getByRole("link", { name: "Errors" })
    .click()
  await expect(heading(page)).toHaveText("Errors")
})

test("the tabs work with the keyboard and a look at the code keeps the text of a form", async ({
  page,
}) => {
  await openAs(page, "admin", "/examples/preferences")
  await page.getByLabel("Display name").fill("Half a name")
  await page.getByRole("tab", { name: "Preview" }).focus()
  await page.keyboard.press("ArrowRight")
  await page.keyboard.press("Enter")
  await expect(fileTabs(page).first()).toBeVisible()
  await fileTabs(page).first().focus()
  await page.keyboard.press("ArrowDown")
  await page.keyboard.press("ArrowDown")
  await page.keyboard.press("ArrowUp")
  await page.keyboard.press("Enter")
  await expect(fileTabs(page).nth(1)).toHaveAttribute("aria-selected", "true")
  await page.getByRole("tab", { name: "Preview" }).click()
  await expect(page.getByLabel("Display name")).toHaveValue("Half a name")
})

test("what one visitor adds stays out of another browser, and a reset removes it", async ({
  page,
  browser,
}) => {
  await openAs(page, "member", "/examples/projects")
  await createProject(page, "Dự án của tôi")
  const mine = page.getByRole("cell", { name: "Dự án của tôi" })
  await expect(mine).toBeVisible()
  const cookies = await page.context().cookies()
  const cookie = cookies.find(({ name }) => name === "sample-projects")
  expect(cookie).toMatchObject({ httpOnly: true, sameSite: "Lax" })

  const other = await browser.newPage()
  await openAs(other, "member", "/examples/projects")
  await expect(other.getByText("Page 1 of 4, 35 projects")).toBeVisible()
  await expect(other.getByText("Dự án của tôi")).toHaveCount(0)
  await other.close()

  await page.reload()
  await expect(mine).toBeVisible()
  await resetSample(page)
  await expect(page.getByText("Sample data reset")).toBeVisible()
  await expect(mine).toHaveCount(0)
  await expect(page.getByText("Page 1 of 4, 35 projects")).toBeVisible()
  await page.reload()
  await expect(page.getByText("Page 1 of 4, 35 projects")).toBeVisible()
})

test("a reset that fails says so in the menu", async ({ page }) => {
  await openAs(page, "member", "/examples/projects")
  await page.route("**/_serverFn/**", (route) => route.abort())
  await resetSample(page)
  await expect(page.getByRole("menu").getByRole("alert")).toHaveText(
    "Could not reset the sample data. Try again."
  )
})

test("an old error of the reset is gone when the menu opens again", async ({
  page,
}) => {
  await openAs(page, "member", "/examples/projects")
  await page.route("**/_serverFn/**", (route) => route.abort())
  await resetSample(page)
  const alert = page.getByRole("menu").getByRole("alert")
  await expect(alert).toBeVisible()
  await page.keyboard.press("Escape")
  await personMenu(page).click()
  await expect(page.getByRole("menu")).toBeVisible()
  await expect(alert).toHaveCount(0)
})

for (const isLost of [false, true]) {
  test(`a reset ${isLost ? "without an answer " : ""}on a page that is then gone opens the last one`, async ({
    page,
  }) => {
    await openAs(page, "member", "/examples/projects")
    for (const name of ["A", "B", "C", "D", "E", "F"]) {
      // oxlint-disable-next-line no-await-in-loop -- one project after the other
      await createProject(page, name)
    }
    await page.goto("/examples/projects?page=5")
    await expect(page.getByText("Page 5 of 5, 41 projects")).toBeVisible()
    await expect(personMenu(page)).toBeEnabled()
    if (isLost) {
      await page.route("**/_serverFn/**", async (route) => {
        if (route.request().method() !== "POST") return route.continue()
        await route.fetch()
        return route.abort()
      })
    }
    await resetSample(page)
    await expect(page).toHaveURL("/examples/projects?page=4")
    await expect(page.getByText("Page 4 of 4, 35 projects")).toBeVisible()
  })
}

test("a browser keeps the cookie of twenty long names", async ({ page }) => {
  test.slow()
  await openAs(page, "member", "/examples/projects")
  for (let count = 10; count < 31; count += 1) {
    const name = `${count} ${"ữ".repeat(57)}`
    // oxlint-disable-next-line no-await-in-loop -- one project after the other
    await createProject(page, name)
    // oxlint-disable-next-line no-await-in-loop -- one project after the other
    await expect(page.getByRole("cell", { name })).toBeVisible()
  }
  await page.reload()
  await expect(
    page.getByRole("cell", { name: `30 ${"ữ".repeat(57)}` })
  ).toBeVisible()
})

test("a cookie of an older shape is dropped", async ({ page, context }) => {
  await openAs(page, "admin", "/examples/projects")
  await context.addCookies([
    {
      name: "sample-projects",
      value: "eyJhIjoxfQ",
      domain: "localhost",
      path: "/",
    },
  ])
  await page.reload()
  await expect(page.getByText("Page 1 of 4, 35 projects")).toBeVisible()
  const cookies = await context.cookies()
  expect(cookies.some(({ name }) => name === "sample-projects")).toBe(false)
})

for (const [prefix, title] of [
  ["", "The examples need cookies"],
  ["/vi", "Các ví dụ cần cookie"],
] as const) {
  test(`without cookies ${prefix}/examples says why, and its link works once they are kept`, async ({
    page,
  }) => {
    const response = await page.goto(
      `${prefix}/login?redirect=${prefix}/examples/users&second=1`
    )
    expect(response?.status()).toBe(400)
    await expect(heading(page)).toHaveText(title)
    await expect(page.locator("body")).toHaveCSS("max-width", "1536px")
    await page.getByRole("link").click()
    await expect(page).toHaveURL(`${prefix}/examples/users`)
  })
}

for (const prefix of ["", "/vi"]) {
  test(`the addresses of ${prefix}/examples/sign-in stay whole on a tablet`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 768, height: 1024 })
    await page.goto(`${prefix}/examples/sign-in`)
    const addresses = page.getByRole("cell", { name: "@example.test" })
    await expect(addresses).toHaveCount(2)
    const lines = await addresses.evaluateAll((cells) =>
      cells.map((cell) => {
        const range = document.createRange()
        range.selectNodeContents(cell)
        return range.getClientRects().length
      })
    )
    expect(lines).toEqual([1, 1])
  })
}

test("the menu of a phone closes when Back changes the page", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto("/docs")
  const menu = page.getByRole("button", { name: "Menu", exact: true })
  const sheet = page.getByRole("dialog")
  await menu.click()
  await sheet.locator('a[href="/examples/sign-in"]').click()
  await expect(page).toHaveURL("/examples/sign-in")
  await expect(sheet).toHaveCount(0)
  await menu.click()
  await expect(sheet).toBeVisible()
  await page.goBack()
  await expect(page).toHaveURL("/docs")
  await expect(sheet).toHaveCount(0)
  await page.goForward()
  await expect(page).toHaveURL("/examples/sign-in")
  await expect(sheet).toHaveCount(0)
})

test("a tab panel shows that it has the focus", async ({ page }) => {
  await openAs(page, "admin", "/examples/account")
  const panel = page.getByRole("tabpanel")
  await expect(panel).toHaveCSS("box-shadow", "none")
  await page.getByRole("tab", { name: "Preview" }).focus()
  await page.keyboard.press("Tab")
  await expect(panel).toBeFocused()
  await expect(panel).not.toHaveCSS("box-shadow", "none")
  await page.getByRole("tab", { name: "Code" }).click()
  await fileTabs(page).first().focus()
  await page.keyboard.press("Tab")
  await expect(page.getByRole("tabpanel").last()).toBeFocused()
  await expect(page.getByRole("tabpanel").last()).not.toHaveCSS(
    "box-shadow",
    "none"
  )
})

test("a crawler without cookies gets few answers, and none for an index", async ({
  baseURL,
}) => {
  const first = await fetch(`${baseURL}/examples/projects`, {
    redirect: "manual",
  })
  expect(first.status).toBe(307)
  const second = await fetch(
    new URL(first.headers.get("location") ?? "", baseURL),
    { redirect: "manual" }
  )
  expect(second.headers.get("x-robots-tag")).toBe("noindex")
  const third = await fetch(
    new URL(second.headers.get("location") ?? "", baseURL),
    { redirect: "manual" }
  )
  expect(third.status).toBe(400)
  expect(third.headers.get("x-robots-tag")).toBe("noindex")
})

for (const redirect of [
  "https://evil.test/",
  "//evil.test",
  "/\\evil.test",
  "/login",
  "/login?redirect=/login",
]) {
  test(`the sign-in leads from ${redirect} to a page of this site`, async ({
    page,
    baseURL,
  }) => {
    await page.goto(`/login?${new URLSearchParams({ redirect })}`)
    expect(new URL(page.url()).origin).toBe(baseURL)
    await expect(heading(page)).toBeVisible()
  })
}

test("the sign-in form refuses a wrong password and opens a real session", async ({
  page,
}) => {
  await page.goto("/examples/sign-in")
  const submit = page.getByRole("main").getByRole("button", { name: "Sign in" })
  await page.getByLabel("Email").fill("member@example.test")
  await page.getByLabel("Password", { exact: true }).fill("wrong")
  await submit.click()
  await expect(page.getByRole("alert")).toBeVisible()
  await page.getByLabel("Password", { exact: true }).fill("password")
  await submit.click()
  await expect(page).toHaveURL("/examples/account")
  await expect(personMenu(page)).toHaveText(/Minh Trần/)
})

for (const [fault, status, title] of [
  ["missing", 404, "Page not found"],
  ["no-access", 403, "You do not have access"],
  ["down", 500, "Something went wrong"],
  ["busy", 503, "The service is unavailable"],
  ["nope", 404, "Page not found"],
] as const) {
  test(`the error page ${fault} answers ${status} inside the site`, async ({
    page,
  }) => {
    await openAs(page, "admin", "/examples/errors")
    const response = await page.goto(`/examples/errors/${fault}`)
    expect(response?.status()).toBe(status)
    await expect(heading(page)).toHaveText(title)
    await expect(personMenu(page)).toBeEnabled()
    if (fault !== "busy") return
    await page.getByRole("link", { name: "Try again" }).click()
    await expect(heading(page)).toHaveText("It worked this time")
    await page.getByRole("link", { name: "Back to the errors" }).click()
    await expect(heading(page)).toHaveText("Errors")
  })
}

test("the links of the errors open the same pages, and busy works on another try", async ({
  page,
}) => {
  await openAs(page, "admin", "/examples/errors")
  await page.getByRole("link", { name: /^Backend busy/ }).click()
  await expect(heading(page)).toHaveText("The service is unavailable")
  await page.getByRole("link", { name: "Try again" }).click()
  await expect(heading(page)).toHaveText("It worked this time")
})

test("a failed note says what helps and keeps its text", async ({ page }) => {
  await openAs(page, "admin", "/examples/errors")
  const note = page.getByRole("textbox", { name: "Note" })
  const send = page.getByRole("button", { name: "Send" })
  const alert = page.getByRole("main").getByRole("alert")
  await note.fill("Hello")
  for (const [answer, text] of [
    ["No access", "Your account cannot do this."],
    ["Broken", "Could not send the note. Try again."],
    ["No answer", /did not answer/],
  ] as const) {
    // oxlint-disable-next-line no-await-in-loop -- one answer after the other
    await page.getByRole("button", { name: answer }).click()
    // oxlint-disable-next-line no-await-in-loop -- one answer after the other
    await send.click()
    // oxlint-disable-next-line no-await-in-loop -- one answer after the other
    await expect(alert).toHaveText(text)
    // oxlint-disable-next-line no-await-in-loop -- one answer after the other
    await expect(note).toHaveValue("Hello")
  }
  await page.getByRole("button", { name: "Saved" }).click()
  await send.click()
  await expect(page.getByText("Note sent")).toBeVisible()
  await expect(alert).toHaveCount(0)
})

for (const [width, isLarge] of [
  [320, false],
  [320, true],
  [390, true],
  [768, false],
  [1440, false],
] as const) {
  test(`every example fits into ${width}${isLarge ? " with text at 200%" : ""}`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 800 })
    if (isLarge) await setLargeText(page)
    const look = async (what: string) => {
      expect.soft(await findTooWide(page), what).toEqual([])
    }
    for (const prefix of ["", "/vi"]) {
      for (const name of names) {
        // oxlint-disable-next-line no-await-in-loop -- one page after the other
        await page.goto(`${prefix}/examples/${name}`)
        // oxlint-disable-next-line no-await-in-loop -- one page after the other
        await look(`${prefix} ${name}`)
      }
    }
    await page.goto("/examples/account")
    await codeTab(page).click()
    await expect(fileTabs(page).first()).toBeVisible()
    await look("code")
    await personMenu(page).click()
    await expect(page.getByRole("menu")).toBeVisible()
    await look("menu")
  })
}

test("the Vietnamese examples say nothing in English", async ({ page }) => {
  const words = () =>
    page.evaluate(() =>
      [...document.body.querySelectorAll("*")].flatMap((element) =>
        element.closest("[lang=en], script, style, tbody")
          ? []
          : [
              element.ariaLabel,
              element.getAttribute("placeholder"),
              element.childElementCount === 0 ? element.textContent : "",
            ].flatMap((text) => text?.trim() || [])
      )
    )
  const same = new Set([
    "Ctrl K",
    "⌘ K",
    "Menu",
    "Tiếng Việt",
    "English",
    "EN",
    "VI",
    "tanstart-kit",
    "Email",
    "Lan Nguyễn",
  ])
  for (const name of [...names, "errors/busy"]) {
    // oxlint-disable-next-line no-await-in-loop -- one page after the other
    await page.goto(`/examples/${name}`)
    // oxlint-disable-next-line no-await-in-loop -- one page after the other
    const english = new Set(await words())
    // oxlint-disable-next-line no-await-in-loop -- one page after the other
    await page.goto(`/vi/examples/${name}`)
    // oxlint-disable-next-line no-await-in-loop -- one page after the other
    const vietnamese = await words()
    expect(vietnamese.length).toBeGreaterThan(8)
    expect
      .soft(
        vietnamese.filter((text) => english.has(text) && !same.has(text)),
        name
      )
      .toEqual([])
  }
})
