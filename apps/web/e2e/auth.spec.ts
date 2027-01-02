import { expect, test } from "@playwright/test"
import type { Page } from "@playwright/test"

import { holdRequests, holdScripts } from "./helpers/hold-requests"
import { loadInParallel } from "./helpers/load-in-parallel"
import { accountMenu, signIn, signOut } from "./helpers/sign-in"

const owner = (page: Page) =>
  page.getByRole("row", { name: /^Name/ }).getByRole("cell")

test("a guest signs in, returns to the page, and signs out", async ({
  page,
  context,
}) => {
  const bodies: Promise<string>[] = []
  page.on("response", (response) => {
    bodies.push(response.text().catch(() => ""))
  })

  await page.goto("/dashboard/probe")
  await expect(page).toHaveURL("/login?redirect=%2Fdashboard%2Fprobe")

  await signIn(page, "lan", "wrong")
  await expect(page.getByRole("alert")).toHaveText(
    "The email or password is wrong."
  )

  await signIn(page, "lan")
  await expect(page).toHaveURL("/dashboard/probe")
  await expect(owner(page)).toHaveText("lan")
  const response = await page.reload({ waitUntil: "networkidle" })
  expect(response?.headers()["cache-control"]).toBe("private, no-store")
  await expect(owner(page)).toHaveText("lan")

  const [cookie] = await context.cookies()
  expect(cookie).toMatchObject({ httpOnly: true, sameSite: "Lax" })
  const text = (await Promise.all(bodies)).join("\n")
  expect(text).toContain("lan@example.test")
  expect(text).not.toMatch(/fake-(access|refresh)-/)

  await signOut(page)
  await expect(page).toHaveURL("/login")
  expect(await context.cookies()).toEqual([])
  await page.goto("/dashboard/probe")
  await expect(page).toHaveURL(/\/login/)
})

test("an answer does not take the focus from a person who types", async ({
  page,
}) => {
  await page.goto("/login")
  const release = await holdRequests(page, "**/_serverFn/**", "POST")
  await signIn(page, "lan", "wrong")
  const email = page.getByLabel("Email")
  const password = page.getByLabel("Password", { exact: true })
  await email.fill("")
  await password.fill("")
  await password.pressSequentially("pass")
  release()
  await expect(page.getByRole("alert").first()).toBeVisible()
  await expect(page.getByRole("button", { name: "Sign in" })).toBeEnabled()
  await expect(email).toHaveAttribute("aria-invalid", "true")
  await expect(password).toBeFocused()
  await page.keyboard.type("word")
  await expect(password).toHaveValue("password")
  await expect(email).toHaveValue("")
})

test("sign-out waits until the page can handle it", async ({ page }) => {
  await page.goto("/login?redirect=/dashboard/probe")
  await signIn(page, "lan")
  await expect(owner(page)).toHaveText("lan")
  const release = await holdScripts(page)
  await page.reload({ waitUntil: "commit" })
  await expect(accountMenu(page)).toBeDisabled()
  release()
  await signOut(page)
  await expect(page).toHaveURL("/login")
})

test("the next user does not see the previous one", async ({ page }) => {
  const visit = async (name: string) => {
    await page.goto("/login?redirect=/dashboard/probe")
    await signIn(page, name)
    await expect(owner(page)).toHaveText(name)
    await signOut(page)
    await expect(page).toHaveURL("/login")
  }
  await visit("lan")
  await visit("minh")
})

test("parallel requests share a refresh", async ({ page }) => {
  await page.goto("/login?redirect=/dashboard/probe")
  await signIn(page, "short")
  await expect(owner(page)).toHaveText("short")

  await loadInParallel(page)
  await loadInParallel(page)
  await loadInParallel(page)
})

test("signs out when the same request made the session larger", async ({
  page,
  context,
}) => {
  await page.goto("/login?redirect=/dashboard/probe")
  await signIn(page, "growing")
  await expect(owner(page)).toHaveText("growing")
  const before = (await context.cookies()).length
  expect(before).toBeGreaterThan(1)
  await signOut(page)
  await expect(page).toHaveURL("/login")
  expect(await context.cookies()).toEqual([])
})

for (const [name, reason] of [
  ["revoked", "the refresh is refused"],
  ["blocked", "the API refuses the token"],
] as const) {
  test(`the session ends when ${reason}`, async ({ page, context }) => {
    await page.goto("/login?redirect=/dashboard/probe")
    await signIn(page, name)
    await expect(page).toHaveURL(
      "/login?redirect=%2Fdashboard%2Fprobe&error=ended"
    )
    await expect.poll(() => context.cookies()).toEqual([])
  })
}

test("a background refresh without a session opens the sign-in page", async ({
  page,
  context,
}) => {
  await page.clock.install()
  await page.goto("/login?redirect=/dashboard/probe")
  await signIn(page, "lan")
  await expect(owner(page)).toHaveText("lan")
  await context.clearCookies()
  await page.clock.fastForward(31_000)
  await page.evaluate(() => window.dispatchEvent(new Event("visibilitychange")))
  await expect(page).toHaveURL("/login?redirect=%2Fdashboard%2Fprobe")
})

test("stays on this site after sign-in", async ({ page }) => {
  await page.goto("/login?redirect=/.//evil.test")
  await signIn(page, "lan")
  await expect(page).toHaveURL("/")
})

test("refuses a sign-in posted by another site", async ({ page, request }) => {
  await page.goto("/login")
  const posted = page.waitForRequest((r) => r.method() === "POST")
  await signIn(page, "lan")
  const original = await posted
  const send = (origin: string, site: string) =>
    request.post(original.url(), {
      headers: {
        ...original.headers(),
        origin,
        "sec-fetch-site": site,
      },
      data: original.postData() ?? "",
    })
  const own = new URL(original.url()).origin
  expect((await send(own, "same-origin")).status()).toBe(200)
  expect((await send("https://evil.test", "cross-site")).status()).toBe(403)
})

for (const [name, path, url] of [
  [
    "a callback nobody started",
    "/auth/callback?code=x&state=y",
    "/login?error=failed",
  ],
  [
    "an unknown provider",
    "/auth/start?provider=nope&redirect=/dashboard/probe",
    "/login?error=failed&redirect=%2Fdashboard%2Fprobe",
  ],
] as const) {
  test(`${name} returns to the sign-in page`, async ({ page }) => {
    await page.goto(path)
    await expect(page).toHaveURL(url)
    await expect(page.getByRole("alert")).toHaveText(
      "Could not sign in. Try again."
    )
  })
}

test("an expired answer without a sign-in in progress opens the home page", async ({
  page,
}) => {
  await page.goto(
    "/auth/callback?error=temporarily_unavailable&error_description=authentication_expired&state=x"
  )
  await expect(page).toHaveURL("/")
})

test("reads the roles of a FastAPI user", async ({ page }) => {
  await page.goto("/login?redirect=/dashboard/probe")
  await signIn(page, "admin")
  await expect(owner(page)).toHaveText("admin")
  const html = await (await page.request.get("/dashboard/probe")).text()
  expect(html).toMatch(/roles:[^}]*"admin"/)
})

test("Back after a sign-in does not show an empty form", async ({ page }) => {
  await page.goto("/")
  await page.getByRole("link", { name: "Sign in" }).click()
  await expect(page).toHaveURL("/login")
  await signIn(page, "lan")
  await expect(page).toHaveURL(/\/dashboard\/?$/)
  await page.goBack()
  await expect(page).toHaveURL("/")
})

for (const [address, target] of [
  ["/login", /\/dashboard\/?$/],
  ["/login?redirect=/dashboard/probe?page=2", "/dashboard/probe?page=2"],
  ["/login?redirect=/login", /\/dashboard\/?$/],
  ["/vi/login", /\/dashboard\/vi\/?$/],
] as const) {
  test(`a signed-in visitor of ${address} goes on`, async ({ page }) => {
    await page.goto("/login?redirect=/")
    await signIn(page, "lan")
    await expect(page).toHaveURL("/")
    await page.goto(address)
    await expect(page).toHaveURL(target)
  })
}
