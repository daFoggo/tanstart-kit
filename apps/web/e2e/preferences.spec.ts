import { expect, test } from "@playwright/test"

test("each visitor's HTML has only their own name", async ({ request }) => {
  const names = ["Quynh", "Minh", "Guest"]
  const pages = await Promise.all(
    names.map(async (name) => {
      const cookie = name === "Guest" ? "" : `display-name=${name}`
      const response = await request.get("/preferences", {
        headers: { cookie },
      })
      expect(response.headers()["cache-control"]).toBe("private, no-store")
      return response.text()
    })
  )

  for (const [index, html] of pages.entries()) {
    for (const name of names) {
      expect(html.includes(name)).toBe(name === names[index])
    }
  }
})

test("hydrates without a second read and refreshes after a save", async ({
  page,
}) => {
  const calls: string[] = []
  page.on("request", (request) => {
    if (request.url().includes("/_serverFn/")) calls.push(request.method())
  })

  await page.goto("/preferences", { waitUntil: "networkidle" })
  const heading = page.getByRole("heading", { level: 1 })
  await expect(heading).toHaveText("Hello, Guest")
  expect(calls).toEqual([])

  const input = page.getByLabel("Display name")
  await expect(input).toHaveValue("")
  const save = page.getByRole("button", { name: "Save" })
  await input.fill("   ")
  await save.click()
  await expect(page.getByRole("alert")).toHaveText("Fill in this field")
  expect(calls).toEqual([])

  await input.fill("Hương")
  await save.click()
  await expect(heading).toHaveText("Hello, Hương")
  expect(calls).toEqual(["POST", "GET"])

  await page.reload()
  await expect(heading).toHaveText("Hello, Hương")
})

test("recovers from a failed read with Try again", async ({ page }) => {
  await page.goto("/", { waitUntil: "networkidle" })
  await page.route("**/_serverFn/**", (route) => route.abort())
  await page.evaluate(() => {
    window.history.pushState({}, "", "/preferences")
  })
  const heading = page.getByRole("heading", { level: 1 })
  await expect(heading).toHaveText("Something went wrong")

  await page.unroute("**/_serverFn/**")
  await page.getByRole("button", { name: "Try again" }).click()
  await expect(heading).toHaveText("Hello, Guest")
})
