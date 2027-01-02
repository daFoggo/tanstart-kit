import { expect, test } from "@playwright/test"

import {
  broken,
  dashboardLog as brokenLog,
  expectLogged,
  failAt,
} from "./helpers/broken"
import { originOf } from "./helpers/ports"
import { readLog } from "./helpers/server-log"
import { signIn } from "./helpers/sign-in"

const dashboardOrigin = originOf("dashboard")
const workingLog = "../dashboard/.output/error.log"

const languages = [
  {
    path: "",
    lang: "en",
    failed: "Something went wrong",
    invalid: "The web address is not valid",
    retry: "Try again",
    home: "Go to the overview",
    reference: "Reference",
    hello: "Hello, lan",
    account: "Probe",
    homeUrl: /\/dashboard\/?$/,
  },
  {
    path: "/vi",
    lang: "vi",
    failed: "Đã có lỗi xảy ra",
    invalid: "Địa chỉ trang không hợp lệ",
    retry: "Thử lại",
    home: "Về trang Tổng quan",
    reference: "Mã tham chiếu",
    hello: "Chào lan",
    account: "Probe",
    homeUrl: /\/dashboard\/vi\/?$/,
  },
]

for (const text of languages) {
  const language = text.path || "/"

  test(`${language}: /dashboard${text.path}/% is a static page whose home link opens the dashboard`, async ({
    page,
  }) => {
    await page.goto("/login?redirect=%2Fdashboard%2F")
    await signIn(page, "lan")
    await expect(page).toHaveURL(/\/dashboard\/?$/)

    const response = await page.goto(
      `${dashboardOrigin}/dashboard${text.path}/%`
    )
    expect(response?.status()).toBe(400)
    expect(response?.headers()["content-security-policy"]).toContain(
      "default-src 'none'"
    )
    await expect(page.locator("html")).toHaveAttribute("lang", text.lang)
    const heading = page.getByRole("heading", { level: 1 })
    await expect(heading).toHaveText(text.invalid)
    await expect(page).toHaveTitle(text.invalid)
    await expect(page.getByText(text.reference)).toHaveCount(0)

    await page.getByRole("link", { name: text.home }).click()
    await expect(page).toHaveURL(text.homeUrl)
    await expect(heading).toHaveText(text.hello)
  })

  for (const place of ["middleware", "root", "shell"]) {
    test(`${language}: a crash in the dashboard ${place} is a static page with its log line`, async ({
      page,
    }) => {
      await page.goto(`${broken}/login?redirect=%2Fdashboard%2F`)
      await signIn(page, "lan")
      await expect(page).toHaveURL(`${broken}/dashboard/`)

      await failAt(page, place)
      const address = `${broken}/dashboard${text.path}/probe?a=1`
      const response = await page.goto(address)
      expect(response?.status()).toBe(500)
      expect(await response?.text()).not.toContain("secret of")
      expect(response?.headers()["content-security-policy"]).toContain(
        "default-src 'none'"
      )
      await expect(page.locator("html")).toHaveAttribute("lang", text.lang)
      const heading = page.getByRole("heading", { level: 1 })
      await expect(heading).toHaveText(text.failed)
      const id = response?.headers()["x-request-id"] ?? ""
      expect(id).toBeTruthy()
      await expect(page.getByText(`${text.reference}: ${id}`)).toBeVisible()
      await expectLogged(id, `secret of ${place}`, brokenLog)

      await page.context().clearCookies({ name: "fail" })
      await page.getByRole("link", { name: text.retry }).click()
      await expect(page).toHaveURL(address)
      await expect(heading).toHaveText(text.account)
      await expect(page.locator("html")).toHaveAttribute("lang", text.lang)
    })
  }
}

test("a dashboard that never answers is an error page after a minute", async ({
  page,
}) => {
  test.setTimeout(90_000)
  await page
    .context()
    .addCookies([{ name: "hang", value: "middleware", url: broken }])
  const response = await page.goto(`${broken}/dashboard/`, { timeout: 80_000 })
  expect(response?.status()).toBe(504)
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "Something went wrong"
  )
  await expect(page.getByRole("link", { name: "Try again" })).toBeVisible()
})

test("sends a browser error report to the dashboard and writes it to the log", async ({
  page,
}) => {
  await page.goto("/login?redirect=%2Fdashboard%2Fprobe%3Fsecret%3D1")
  await signIn(page, "lan")
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Probe")
  await expect(
    page.getByRole("button", { name: /^Account menu/ })
  ).toBeEnabled()

  const message = `dashboard-thrown-${Date.now()}`
  const answer = page.waitForResponse("**/dashboard/api/browser-errors")
  await page.evaluate((text) => {
    setTimeout(() => {
      throw new TypeError(text)
    })
  }, message)
  const response = await answer
  expect(response.status()).toBe(204)
  expect(new URL(response.url()).pathname).toBe("/dashboard/api/browser-errors")
  expect(response.request().postDataJSON()).toMatchObject({
    name: "TypeError",
    message,
    path: "/dashboard/probe",
  })

  await expect
    .poll(async () =>
      (await readLog(workingLog)).find(
        (line) => line.kind === "browser" && line.message === message
      )
    )
    .toMatchObject({
      kind: "browser",
      name: "TypeError",
      message,
      path: "/dashboard/probe",
    })
})

test("answers health checks at /dashboard/api/health", async ({ request }) => {
  const response = await request.get("/dashboard/api/health")
  expect(response.status()).toBe(200)
  expect(response.headers()["cache-control"]).toBe("no-store")
  expect(await response.json()).toEqual({ ok: true })
})
