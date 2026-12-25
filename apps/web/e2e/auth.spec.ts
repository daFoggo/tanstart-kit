import { expect, test } from "@playwright/test"
import type { Page } from "@playwright/test"

import { holdScripts } from "./helpers/hold-requests"
import { loadInParallel } from "./helpers/load-in-parallel"
import { signIn } from "./helpers/sign-in"

const heading = (page: Page) => page.getByRole("heading", { level: 1 })

test("a guest signs in, returns to the page, and signs out", async ({
  page,
  context,
}) => {
  const bodies: Promise<string>[] = []
  page.on("response", (response) => {
    bodies.push(response.text().catch(() => "")) // why: redirects have no body
  })

  await page.goto("/account")
  await expect(page).toHaveURL("/login?redirect=%2Faccount")

  await signIn(page, "lan", "wrong")
  await expect(page.getByRole("alert")).toHaveText(
    "The email or password is wrong."
  )

  await signIn(page, "lan")
  await expect(page).toHaveURL("/account")
  await expect(heading(page)).toHaveText("lan")
  const response = await page.reload({ waitUntil: "networkidle" })
  expect(response?.headers()["cache-control"]).toBe("private, no-store")
  await expect(heading(page)).toHaveText("lan")

  const [cookie] = await context.cookies()
  expect(cookie).toMatchObject({ httpOnly: true, sameSite: "Lax" })
  const text = (await Promise.all(bodies)).join("\n")
  expect(text).toContain("lan@example.test")
  expect(text).not.toMatch(/fake-(access|refresh)-/)

  await page.getByRole("button", { name: "Sign out" }).click()
  await expect(page).toHaveURL("/login")
  expect(await context.cookies()).toEqual([])
  await page.goto("/account")
  await expect(page).toHaveURL(/\/login/)
})

test("sign-out waits until the page can handle it", async ({ page }) => {
  await page.goto("/login?redirect=/account")
  await signIn(page, "lan")
  await expect(heading(page)).toHaveText("lan")
  const release = await holdScripts(page)
  await page.reload({ waitUntil: "commit" })
  const signOut = page.getByRole("button", { name: "Sign out" })
  await expect(signOut).toBeDisabled()
  release()
  await signOut.click()
  await expect(page).toHaveURL("/login")
})

test("the next user does not see the previous one", async ({ page }) => {
  const visit = async (name: string) => {
    await page.goto("/login?redirect=/account")
    await signIn(page, name)
    await expect(heading(page)).toHaveText(name)
    await page.getByRole("button", { name: "Sign out" }).click()
    await expect(page).toHaveURL("/login")
  }
  await visit("lan")
  await visit("minh")
})

test("parallel requests share a refresh", async ({ page }) => {
  await page.goto("/login?redirect=/account")
  await signIn(page, "short")
  await expect(heading(page)).toHaveText("short")

  await loadInParallel(page)
  await loadInParallel(page)
  await loadInParallel(page)
})

test("signs out when the same request made the session larger", async ({
  page,
  context,
}) => {
  await page.goto("/login?redirect=/account")
  await signIn(page, "growing")
  await expect(heading(page)).toHaveText("growing")
  const before = (await context.cookies()).length
  expect(before).toBeGreaterThan(1)
  await page.getByRole("button", { name: "Sign out" }).click()
  await expect(page).toHaveURL("/login")
  expect(await context.cookies()).toEqual([])
})

for (const [name, reason] of [
  ["revoked", "the refresh is refused"],
  ["blocked", "the API refuses the token"],
] as const) {
  test(`the session ends when ${reason}`, async ({ page, context }) => {
    await page.goto("/login?redirect=/account")
    await signIn(page, name)
    await expect(page).toHaveURL(/\/login/)
    await expect.poll(() => context.cookies()).toEqual([])
  })
}

test("a background refresh without a session opens the sign-in page", async ({
  page,
  context,
}) => {
  await page.clock.install()
  await page.goto("/login?redirect=/account")
  await signIn(page, "lan")
  await expect(heading(page)).toHaveText("lan")
  await context.clearCookies()
  await page.clock.fastForward(31_000)
  await page.evaluate(() => window.dispatchEvent(new Event("visibilitychange")))
  await expect(page).toHaveURL("/login", { timeout: 3000 })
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
    "/auth/start?provider=nope&redirect=/account",
    "/login?error=failed&redirect=%2Faccount",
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

test("reads the roles of a FastAPI user", async ({ page }) => {
  await page.goto("/login?redirect=/account")
  await signIn(page, "admin")
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("admin")
  // why: no page shows the roles, but the page data that React reads holds them
  const html = await (await page.request.get("/account")).text()
  expect(html).toMatch(/roles:[^}]*"admin"/)
})
