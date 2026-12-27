import { expect, test } from "@playwright/test"

import { signIn } from "./helpers/sign-in"

test("both apps keep the session in ten rounds of parallel refreshes", async ({
  page,
}) => {
  await page.goto("/login?redirect=/dashboard/account")
  await signIn(page, "short")
  await expect(page).toHaveURL("/dashboard/account")

  const paths = ["/", "/dashboard/account"]
  const asked = [...paths, ...paths, ...paths]
  for (let round = 0; round < 10; round += 1) {
    // oxlint-disable-next-line no-await-in-loop -- each round needs the cookie of the one before
    const answers = await Promise.all(
      asked.map((path) => page.request.get(path))
    )
    expect(answers.map((answer) => new URL(answer.url()).pathname)).toEqual(
      asked
    )
  }
  await page.goto("/")
  await expect(page.getByRole("link", { name: "Open dashboard" })).toBeVisible()
})

test("the address that renews a session gives nothing away", async ({
  page,
  request,
}) => {
  const guest = await request.get("/api/session")
  expect(guest.status()).toBe(204)
  expect(guest.headers()["set-cookie"]).toBeUndefined()

  await page.goto("/login")
  await signIn(page, "short")
  await expect(page).toHaveURL(/\/dashboard\/?$/)
  const answer = await page.request.get("/api/session")
  expect(answer.status()).toBe(204)
  expect(answer.headers()["cache-control"]).toBe("private, no-store")
  expect(await answer.text()).toBe("")
})
