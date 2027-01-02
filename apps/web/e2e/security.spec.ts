import { expect, test } from "@playwright/test"
import type { Page } from "@playwright/test"

import { signIn } from "./helpers/sign-in"

async function recordViolations(page: Page) {
  const violations: string[] = []
  await page.exposeFunction("reportViolation", (text: string) => {
    violations.push(text)
  })
  await page.addInitScript(() => {
    document.addEventListener("securitypolicyviolation", (event) => {
      const report: unknown = Reflect.get(window, "reportViolation")
      if (typeof report === "function") {
        report(`${event.effectiveDirective} ${event.blockedURI}`)
      }
    })
  })
  return violations
}

test("every page has a policy with a new nonce", async ({ request }) => {
  const nonces = new Set<string>()
  const responses = await Promise.all(
    ["/", "/", "/login", "/missing"].map((path) => request.get(path))
  )
  for (const response of responses) {
    const policy = response.headers()["content-security-policy"] ?? ""
    const nonce = /'nonce-([^']+)'/.exec(policy)?.[1] ?? ""
    expect(nonce.length).toBeGreaterThan(20)
    nonces.add(nonce)
    expect(policy).toBe(
      `default-src 'self'; script-src 'self' 'nonce-${nonce}'; style-src 'self' 'nonce-${nonce}'; style-src-attr 'unsafe-inline'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'`
    )
  }
  expect(nonces.size).toBe(4)
})

test("no page breaks the policy", async ({ page }) => {
  const violations = await recordViolations(page)
  await page.goto("/", { waitUntil: "networkidle" })
  await page.goto("/login?redirect=/dashboard/preferences")
  await signIn(page, "lan")
  await page.getByLabel("Display name").fill("Lan")
  await page.getByRole("button", { name: "Save" }).click()
  await expect(page.getByText("Name saved")).toBeVisible()
  await page.goto("/missing", { waitUntil: "networkidle" })
  await page.goto("/dashboard/account")
  await expect(page.getByRole("main")).toContainText("lan@")
  await page.reload({ waitUntil: "networkidle" })
  expect(violations).toEqual([])
})

test("an injected script does not run", async ({ page }) => {
  const violations = await recordViolations(page)
  await page.route("/", async (route) => {
    const response = await route.fetch()
    const body = await response.text()
    await route.fulfill({
      response,
      body: body.replace("</body>", "<script>document.title='bad'</script>$&"),
    })
  })
  await page.goto("/", { waitUntil: "networkidle" })
  await expect(page).not.toHaveTitle("bad")
  expect(violations).toEqual(["script-src-elem inline"])
})

test("every response has the fixed headers", async ({ request }) => {
  const html = await (await request.get("/")).text()
  const script = /\/assets\/[^"']+\.js/.exec(html)?.[0] ?? ""
  expect(script).not.toBe("")
  const responses = await Promise.all(
    ["/", script, "/api/health", "/auth/callback"].map((path) =>
      request.get(path, { maxRedirects: 0 })
    )
  )
  for (const response of responses) {
    expect(response.headers(), response.url()).toMatchObject({
      "x-content-type-options": "nosniff",
      "referrer-policy": "strict-origin-when-cross-origin",
      "permissions-policy": "camera=(), microphone=(), geolocation=()",
      "strict-transport-security": "max-age=31536000",
    })
  }
})

test("the health check answers", async ({ request }) => {
  const response = await request.get("/api/health")
  expect(response.status()).toBe(200)
  expect(response.headers()["cache-control"]).toBe("no-store")
  expect(await response.json()).toEqual({ ok: true })
})

for (const path of ["/no-route", "/dashboard/no-route"]) {
  test(`refuses a write to ${path} from another site`, async ({ request }) => {
    const response = await request.post(path, {
      headers: { "Sec-Fetch-Site": "cross-site" },
    })
    expect(response.status()).toBe(403)
    expect(await response.text()).toBe("Forbidden")
  })
}
