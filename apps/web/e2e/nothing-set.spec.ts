import { expect, test } from "@playwright/test"

import { originOf } from "./helpers/ports"
import { recordProblems } from "./helpers/problems"
import { readLog } from "./helpers/server-log"
import { accountMenu, signIn } from "./helpers/sign-in"

const bare = originOf("bareWeb")
const bareDashboard = originOf("bareDashboard")
const lostDashboard = originOf("lostDashboard")

test("the landing page answers, and the log says that no sign-in is set up", async ({
  page,
}) => {
  const problems = recordProblems(page)
  const response = await page.goto(bare, { waitUntil: "networkidle" })
  expect(response?.status()).toBe(200)
  expect(problems).toEqual([])
  await expect
    .poll(async () => (await readLog(".output/bare.log")).map((l) => l.message))
    .toContainEqual(expect.stringContaining("No sign-in is set up"))
})

for (const [path, note] of [
  ["/login", "Sign-in is not set up yet."],
  ["/vi/login?error=ended", "Chưa thiết lập đăng nhập."],
] as const) {
  test(`${path} says that sign-in is not set up`, async ({ page }) => {
    const problems = recordProblems(page)
    await page.goto(bare + path, { waitUntil: "networkidle" })
    await expect(page.getByRole("main").getByRole("note")).toHaveText(note)
    await expect(page.getByRole("textbox")).toHaveCount(0)
    await expect(page.getByRole("alert")).toHaveCount(0)
    expect(problems).toEqual([])
  })
}

test("the dashboard leads to that page", async ({ page }) => {
  await page.goto(`${bareDashboard}/dashboard`)
  await expect(page).toHaveURL(`${bare}/login?redirect=%2Fdashboard%2F`)
})

test("the session of a deployment that had sign-in opens nothing", async ({
  page,
}) => {
  await page.goto("/login?redirect=/dashboard/preferences")
  await signIn(page, "lan")
  await expect(accountMenu(page)).toBeEnabled()

  await page.goto(`${bareDashboard}/dashboard/preferences`)
  await expect(page).toHaveURL(
    `${bare}/login?redirect=%2Fdashboard%2Fpreferences&error=ended`
  )
  await expect(page.getByRole("main").getByRole("note")).toBeVisible()
})

test("a dashboard that lacks web's provider asks to sign in, and stops there", async ({
  page,
  baseURL,
}) => {
  await page.goto("/login?redirect=/dashboard/preferences")
  await signIn(page, "lan")
  await expect(accountMenu(page)).toBeEnabled()

  await page.goto(`${lostDashboard}/dashboard/preferences`)
  await expect(page).toHaveURL(
    `${baseURL}/login?redirect=%2Fdashboard%2Fpreferences&error=ended`
  )
  await expect(page.getByRole("button", { name: "Sign in" })).toBeEnabled()
})
