import { expect, test } from "@playwright/test"
import type { Locator, Page } from "@playwright/test"

import { findTooWide, setLargeText } from "./helpers/large-text"
import { signOut } from "./helpers/sign-in"

const KEYCLOAK = "http://localhost:8080"
const MAILBOX = "http://localhost:8025/api/v1"

const openKeycloak = async (page: Page, returnTo = "/dashboard/account") => {
  await page.goto(
    `/auth/start?${new URLSearchParams({ provider: "keycloak", redirect: returnTo }).toString()}`
  )
  await expect(page.locator("#username")).toBeVisible()
}

const chooseTheme = (page: Page, value: string) =>
  page
    .context()
    .addCookies([{ name: "theme", value, url: "http://localhost:4173" }])

const enter = async (page: Page, username = "lan", password = "password") => {
  await page.locator("#username").fill(username)
  await page.locator("#password").fill(password)
  await page.locator("#kc-login").click()
}

async function choosePassword(page: Page, password: string) {
  await page.locator("#password-new").fill(password)
  await page.locator("#password-confirm").fill(password)
  await page.locator("[type=submit]").click()
}

async function linkFromMail(page: Page, to: string, seen: number) {
  let id = ""
  await expect(async () => {
    const found = await page.request.get(`${MAILBOX}/search?query=to:${to}`)
    const { messages } = await found.json()
    expect(messages).toHaveLength(seen)
    id = messages[0].ID
  }).toPass({ timeout: 10_000 })
  const { Text: text, Subject: subject } = await (
    await page.request.get(`${MAILBOX}/message/${id}`)
  ).json()
  return { subject, link: /http:\/\/localhost:8080\S+/.exec(text)?.[0] ?? "" }
}

const looks = (control: Locator) =>
  control.evaluate(async (element) => {
    await Promise.all(element.getAnimations().map(({ finished }) => finished))
    const style = getComputedStyle(element)
    return Object.fromEntries(
      [
        "height",
        "fontFamily",
        "fontSize",
        "fontWeight",
        "borderRadius",
        "borderColor",
        "borderWidth",
        "color",
        "backgroundColor",
        "paddingInlineStart",
      ].map((name) => [
        name,
        style.getPropertyValue(name) || Reflect.get(style, name),
      ])
    )
  })

test("the sign-in page loads our stylesheet and nothing from elsewhere", async ({
  page,
}) => {
  await page.goto("/login")
  const hosts = new Set<string>()
  page.on("request", (request) => {
    if (!request.url().startsWith("data:"))
      hosts.add(new URL(request.url()).origin)
  })
  await openKeycloak(page)
  await page.waitForLoadState("networkidle")
  expect([...hosts].toSorted()).toEqual(["http://localhost:4173", KEYCLOAK])
  const sheets = await page.evaluate(() =>
    Array.from(document.styleSheets, ({ href }) => href ?? "").filter(Boolean)
  )
  expect(sheets.length).toBeGreaterThan(0)
  for (const sheet of sheets) expect(sheet).not.toMatch(/patternfly|login\.css/)
})

test("the browser keeps the files of the theme", async ({ page }) => {
  const script = page.waitForResponse(/\/login\/tanstart\/.*\.js$/)
  await openKeycloak(page)
  expect((await script).headers()["cache-control"]).toMatch(/max-age=[1-9]/)
})

for (const theme of ["light", "dark"]) {
  test(`fields and buttons look as on our own page, ${theme}`, async ({
    page,
  }) => {
    await chooseTheme(page, theme)
    await page.goto("/login")
    const submit = page.locator("button[type=submit]").first()
    await expect(submit).toBeEnabled()
    const field = await looks(page.getByLabel("Email"))
    const button = await looks(submit)
    await openKeycloak(page)
    await page.locator("#kc-login").focus()
    await page.locator("h1").click()
    await expect.poll(() => looks(page.locator("#username"))).toEqual(field)
    await expect.poll(() => looks(page.locator("#kc-login"))).toEqual(button)
  })
}

test("the server's message is in Vietnamese and tied to its field", async ({
  page,
}) => {
  await openKeycloak(page, "/dashboard/vi/account")
  await enter(page, "nobody", "wrong-password")
  await expect(page.locator("#username")).toHaveAccessibleDescription(
    "Tên người dùng hoặc mật khẩu không hợp lệ."
  )
  await expect(page.locator("html")).toHaveAttribute("lang", "vi")
})

test("language and theme come along, and system takes over again", async ({
  page,
}) => {
  await page.emulateMedia({ colorScheme: "light" })
  await chooseTheme(page, "dark")
  await openKeycloak(page, "/dashboard/vi/account")
  const root = page.locator("html")
  await expect(root).toHaveClass(/dark/)
  await page.getByRole("link", { name: "Quên mật khẩu?" }).click()
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "Quên mật khẩu?"
  )
  await expect(root).toHaveClass(/dark/)

  await chooseTheme(page, "system")
  await openKeycloak(page)
  await expect(root).not.toHaveClass(/dark|light/)
  await expect(page.locator("#kc-login")).toHaveValue("Sign in")
  await page.getByRole("link", { name: "Tiếng Việt" }).click()
  await expect(page.locator("#kc-login")).toHaveValue("Đăng nhập")
})

for (const { link, field } of [
  { link: "Forgot password?", field: "#username" },
  { link: "Register", field: "#email" },
]) {
  test(`the page behind "${link}" is laid out as our own sign-in`, async ({
    page,
  }) => {
    await openKeycloak(page)
    await page.getByRole("link", { name: link }).click()
    const input = await page.locator(field).boundingBox()
    const submit = await page.locator("[type=submit]").boundingBox()
    expect(submit?.width).toBe(input?.width)
    const back = page.getByRole("link", { name: "Back to sign-in" })
    await expect(back).toHaveCount(1)
    const tray = await page.locator("[data-slot=frame]").boundingBox()
    const above = await back.boundingBox()
    expect((above?.y ?? 0) + (above?.height ?? 0)).toBeLessThan(tray?.y ?? 0)
    await back.click()
    await expect(page.locator("#kc-login")).toBeVisible()
  })
}

for (const returnTo of ["/dashboard/account", "/dashboard/vi/account"]) {
  for (const { width, isLarge } of [
    { width: 320, isLarge: false },
    { width: 320, isLarge: true },
    { width: 390, isLarge: true },
  ]) {
    test(`fits ${width} px${isLarge ? " with large text" : ""} from ${returnTo}`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 640 })
      if (isLarge) await setLargeText(page)
      await page.goto(returnTo)
      await expect(page.getByRole("link", { name: /Keycloak/ })).toBeVisible()
      expect(await findTooWide(page)).toEqual([])
      await openKeycloak(page, returnTo)
      expect(await findTooWide(page)).toEqual([])
      await page.locator("#kc-registration a").click()
      await expect(page.locator("#email")).toBeVisible()
      expect(await findTooWide(page)).toEqual([])
    })
  }
}

const signOutInVietnamese = async (page: Page) => {
  await page.goto("/dashboard/vi/account")
  await signOut(page, /^Menu tài khoản/, "Đăng xuất")
}

test("signing out ends the Keycloak session without a question", async ({
  page,
}) => {
  await openKeycloak(page)
  await enter(page)
  await expect(page).toHaveURL("/dashboard/account")
  const asked: string[] = []
  page.on("framenavigated", (frame) => asked.push(frame.url()))
  await signOutInVietnamese(page)
  await expect(page).toHaveURL("/vi/login")
  expect(asked.filter((url) => url.startsWith(KEYCLOAK))).toEqual([])
  await page.goto("/dashboard/account")
  await expect(page).toHaveURL("/login?redirect=%2Fdashboard%2Faccount")
  await openKeycloak(page)
})

test("signing out asks when another app uses the Keycloak session", async ({
  page,
}) => {
  await openKeycloak(page)
  await enter(page)
  await expect(page).toHaveURL("/dashboard/account")
  await page.goto(
    `${KEYCLOAK}/realms/tanstart/protocol/openid-connect/auth?client_id=other&response_type=code&scope=openid&redirect_uri=http://localhost:4173/other`
  )
  await expect(page).toHaveURL(/\/other\?.*code=/)

  await signOutInVietnamese(page)
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Đăng xuất")
  expect(await page.context().cookies("http://localhost:4173")).toEqual([])
  await page.locator("#kc-logout").click()
  await expect(page).toHaveURL("/vi/login")
  await openKeycloak(page)
})

test("an expired sign-in starts again and keeps its address", async ({
  page,
}) => {
  const returnTo = "/dashboard/projects?page=2&sort=-name"
  await openKeycloak(page, returnTo)
  await page.goto(
    "/auth/callback?error=temporarily_unavailable&error_description=authentication_expired"
  )
  await enter(page)
  await expect(page).toHaveURL(returnTo)
})

test("registers and resets a password by mail, in Vietnamese", async ({
  page,
}) => {
  const name = `mai${Date.now()}`
  const email = `${name}@example.test`
  await openKeycloak(page, "/dashboard/vi/account")
  await page.getByRole("link", { name: "Đăng ký" }).click()
  await page.locator("#username").fill(name)
  await page.locator("#email").fill(email)
  await page.locator("#firstName").fill("Mai")
  await page.locator("#lastName").fill("Trần")
  await page.getByRole("button", { name: "Đăng ký" }).click()
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "Xác minh email"
  )
  const verify = await linkFromMail(page, email, 1)
  expect(verify.subject).toBe("Xác thực email")
  await page.goto(verify.link)
  await choosePassword(page, "correct-horse")
  await expect(page).toHaveURL("/dashboard/vi/account")

  await signOutInVietnamese(page)
  await expect(page).toHaveURL("/vi/login")
  await openKeycloak(page, "/dashboard/vi/account")
  await page.getByRole("link", { name: "Quên mật khẩu?" }).click()
  await page.locator("#username").fill(name)
  await page.locator("[type=submit]").click()
  const reset = await linkFromMail(page, email, 2)
  await page.goto(reset.link)
  await choosePassword(page, "battery-staple")
  await expect(page).toHaveURL("/dashboard/vi/account")
})
