import { expect, test } from "@playwright/test"
import type { Page } from "@playwright/test"

// why: the same address the server gets as APP_URL
const site = `http://localhost:${process.env.E2E_PORT ?? "4173"}`

const attributes = (page: Page, selector: string, name: string) =>
  page
    .locator(`head ${selector}`)
    .evaluateAll(
      (found, attribute) => found.map((tag) => tag.getAttribute(attribute)),
      name
    )

const pairs = (page: Page, selector: string, key: string, value: string) =>
  page
    .locator(`head ${selector}`)
    .evaluateAll(
      (found, [from = "", to = ""]) =>
        Object.fromEntries(
          found.map((tag) => [tag.getAttribute(from), tag.getAttribute(to)])
        ),
      [key, value]
    )

const head = async (page: Page) => ({
  title: await page.title(),
  robots: await attributes(page, 'meta[name="robots"]', "content"),
  description: await attributes(page, 'meta[name="description"]', "content"),
  canonical: await attributes(page, 'link[rel="canonical"]', "href"),
  languages: await pairs(page, 'link[rel="alternate"]', "hreflang", "href"),
  og: await pairs(page, 'meta[property^="og:"]', "property", "content"),
})

for (const path of ["/login", "/vi/login", "/preferences", "/missing"]) {
  test(`${path} is not indexed`, async ({ page }) => {
    await page.goto(path)
    expect(await head(page)).toMatchObject({
      robots: ["noindex"],
      canonical: [],
      languages: {},
    })
  })
}

const languages = {
  en: `${site}/`,
  vi: `${site}/vi/`,
  "x-default": `${site}/`,
}

for (const [path, locale, title] of [
  ["/?utm_source=x", "en", "Project ready!"],
  ["/vi/?utm_source=x", "vi", "Dự án đã sẵn sàng!"],
] as const) {
  test(`${path} describes itself in both languages`, async ({ page }) => {
    await page.goto(path, { waitUntil: "networkidle" })
    const found = await head(page)
    expect(found).toMatchObject({
      title,
      robots: ["index, follow"],
      canonical: [languages[locale]],
      languages,
      og: {
        "og:title": title,
        "og:description": found.description[0],
        "og:url": languages[locale],
        "og:locale": locale,
        "og:type": "website",
      },
    })
    expect(found.description).toHaveLength(1)
  })
}

for (const path of ["/", "/sitemap.xml", "/robots.txt"]) {
  test(`a forged host changes no address in ${path}`, async ({ request }) => {
    const response = await request.get(path, {
      headers: { host: "evil.test", "x-forwarded-host": "evil.test" },
    })
    const body = await response.text()
    expect(body).toContain(site)
    expect(body).not.toContain("evil.test")
  })
}

test("robots.txt leads to the sitemap", async ({ request }) => {
  const robots = await request.get("/robots.txt")
  expect(robots.headers()["content-type"]).toContain("text/plain")
  expect(await robots.text()).toContain(`\nSitemap: ${site}/sitemap.xml\n`)

  const sitemap = await request.get("/sitemap.xml")
  expect(sitemap.headers()["content-type"]).toContain("application/xml")
  const urls = [...(await sitemap.text()).matchAll(/<loc>([^<]+)<\/loc>/g)]
  expect(urls.map(([, url]) => url)).toEqual([languages.en, languages.vi])
})

for (const url of [languages.en, languages.vi]) {
  test(`${url} from the sitemap can be indexed`, async ({ page }) => {
    const response = await page.goto(url)
    expect(response?.status()).toBe(200)
    expect(response?.request().redirectedFrom()).toBeNull()
    expect(await head(page)).toMatchObject({
      robots: ["index, follow"],
      canonical: [url],
    })
  })
}
