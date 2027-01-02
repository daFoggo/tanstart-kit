import { expect, test } from "@playwright/test"
import type { Page } from "@playwright/test"

const navs = (page: Page) => [
  page.getByRole("navigation", { name: "Guides and examples" }),
  page.getByRole("navigation", { name: "On this page" }),
]

for (const width of [1280, 1920]) {
  test(`the lists beside a guide stand still while the page scrolls at ${width}`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 800 })
    await page.goto("/docs/start-a-project")
    const places = () =>
      Promise.all(navs(page).map(async (nav) => (await nav.boundingBox())?.y))
    const before = await places()
    await page.evaluate(() => {
      scrollTo(0, 400)
    })
    await expect.poll(() => page.evaluate(() => scrollY)).toBe(400)
    expect(await places()).toEqual(before)
  })
}

test("the sidebar shows the open page, and keeps its place between an example and a guide", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 500 })
  await page.goto("/examples/errors")
  const sidebar = page.getByRole("navigation", { name: "Guides and examples" })
  const link = (name: string) =>
    sidebar.getByRole("link", { name, exact: true })
  const top = async (name: string) => (await link(name).boundingBox())?.y

  const follow = async (name: string) => {
    await link(name).scrollIntoViewIfNeeded()
    const before = await top(name)
    await link(name).click()
    await expect(link(name)).toHaveAttribute("aria-current", "page")
    expect(await top(name)).toBe(before)
  }

  await follow("Data")
  await follow("Errors")

  await page.goto("/docs/standards")
  await expect(link("Standards")).toBeInViewport()
})
