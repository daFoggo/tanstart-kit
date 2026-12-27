import { expect, test } from "@playwright/test"

import { broken, expectLogged, failAt } from "./helpers/broken"
import { originOf } from "./helpers/ports"

const web = originOf("web")
const withoutSecret = originOf("webWithoutSecret")
const languages = [
  {
    path: "",
    lang: "en",
    failed: "Something went wrong",
    invalid: "The web address is not valid",
    retry: "Try again",
    home: "Go to the home page",
    reference: "Reference",
  },
  {
    path: "/vi",
    lang: "vi",
    failed: "Đã có lỗi xảy ra",
    invalid: "Địa chỉ trang không hợp lệ",
    retry: "Thử lại",
    home: "Về trang chủ",
    reference: "Mã tham chiếu",
  },
]

test.describe("without JavaScript", () => {
  test.use({ javaScriptEnabled: false })

  for (const text of languages) {
    const language = text.path || "/"

    for (const address of ["/%", "/%E0%A4%A"]) {
      test(`${language}: ${address} is a page that leads home`, async ({
        page,
        baseURL,
      }) => {
        const response = await page.goto(baseURL + text.path + address)
        expect(response?.status()).toBe(400)
        await expect(page.locator("html")).toHaveAttribute("lang", text.lang)
        const heading = page.getByRole("heading", { level: 1 })
        await expect(heading).toHaveText(text.invalid)
        await expect(page).toHaveTitle(text.invalid)
        await expect(page.getByText(text.reference)).toHaveCount(0)
        await page.getByRole("link", { name: text.home }).click()
        await expect(page).toHaveURL(`${text.path}/`)
      })
    }

    for (const place of ["middleware", "root", "shell"]) {
      test(`${language}: a crash in the ${place} is a page that can be tried again`, async ({
        page,
      }) => {
        await failAt(page, place)
        const address = `${broken}${text.path}/login?redirect=%2F`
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
        await expect(page.getByText(`${text.reference}: ${id}`)).toBeVisible()
        await expectLogged(id, `secret of ${place}`)

        await page.context().clearCookies()
        await page.getByRole("link", { name: text.retry }).click()
        await expect(page).toHaveURL(address)
        await expect(page.getByRole("textbox").first()).toBeVisible()
      })
    }

    test(`${language}: a broken configuration is a page`, async ({ page }) => {
      const response = await page.goto(`${withoutSecret}${text.path}/login`)
      expect(response?.status()).toBe(500)
      const heading = page.getByRole("heading", { level: 1 })
      await expect(heading).toHaveText(text.failed)
      await expect(page.getByText(text.reference)).toHaveCount(0)
      await expect(page.getByRole("link", { name: text.retry })).toBeVisible()
    })
  }

  for (const [theme, scheme, background] of [
    ["", "light", "oklch(0.991 0 0)"],
    ["", "dark", "oklch(0.173 0 0)"],
    ["dark", "light", "oklch(0.173 0 0)"],
    ["light", "dark", "oklch(0.991 0 0)"],
  ] as const) {
    test(`the theme ${theme || "of the system"} on a ${scheme} system`, async ({
      page,
      baseURL,
    }) => {
      if (theme) {
        await page
          .context()
          .addCookies([{ name: "theme", value: theme, url: baseURL }])
      }
      await page.emulateMedia({ colorScheme: scheme })
      await page.goto(`${baseURL}/%`)
      await expect(page.locator("body")).toHaveCSS(
        "background-color",
        background
      )
    })
  }
})

const program = { Accept: "*/*" }
const person = { Accept: "text/html" }
for (const [address, headers, status, type] of [
  [`${web}/%`, person, 400, "text/html"],
  [`${web}/%`, program, 400, "application/json"],
  [`${web}/assets/old.js`, program, 404, "application/json"],
  [`${web}/assets/old.js`, person, 404, "text/html"],
  [`${withoutSecret}/api/health`, program, 500, "application/json"],
  [`${broken}/`, { ...program, Cookie: "fail=root" }, 500, "application/json"],
  [`${broken}/`, { ...person, Cookie: "fail=root" }, 500, "text/html"],
  [
    `${broken}/api/health`,
    { ...program, Cookie: "fail=middleware" },
    500,
    "application/json",
  ],
] as const) {
  test(`${address} answers ${headers.Accept} with ${type}`, async ({
    request,
  }) => {
    const response = await request.get(address, { headers })
    expect(response.status()).toBe(status)
    expect(response.headers()["content-type"]).toContain(type)
    expect(await response.text()).not.toContain("secret of")
    if (type === "text/html") {
      expect(response.headers()["x-content-type-options"]).toBe("nosniff")
    }
  })
}
