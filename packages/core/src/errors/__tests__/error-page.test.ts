import { readFile } from "node:fs/promises"

import { expect, test } from "vite-plus/test"

import { errorPage, wantsPage } from "../error-page"

const messages = {
  en: {
    title: "Something went wrong",
    text: "The problem is on our side. Wait a moment, then try again.",
    badUrlTitle: "The web address is not valid",
    badUrlText: "Check the address, or go to the home page.",
    notFoundTitle: "Page not found",
    notFoundText: "This page does not exist, or it was removed.",
    reference: "Reference:",
    retry: "Try again",
    home: "Go to the home page",
  },
  vi: {
    title: "Đã có lỗi xảy ra",
    text: "Đây là lỗi của hệ thống. Hãy đợi một lát rồi thử lại.",
    badUrlTitle: "Địa chỉ trang không hợp lệ",
    badUrlText: "Hãy kiểm tra lại địa chỉ hoặc về trang chủ.",
    notFoundTitle: "Không tìm thấy trang",
    notFoundText: "Trang này không tồn tại hoặc đã bị xoá.",
    reference: "Mã tham chiếu:",
    retry: "Thử lại",
    home: "Về trang chủ",
  },
}

const open = (path: string, headers: Record<string, string> = {}) =>
  new Request(`https://app.test${path}`, { headers })
const read = (
  path: string,
  status = 500,
  headers: Record<string, string> = {},
  locale: "en" | "vi" = path.startsWith("/vi/") ? "vi" : "en",
  homeHref = locale === "vi" ? "/vi/" : "/"
) =>
  errorPage({
    status,
    request: open(path, headers),
    locale,
    homeHref,
    texts: messages[locale],
  }).text()

test("only a request that accepts HTML gets a page", () => {
  expect(wantsPage(open("/", { Accept: "text/html,*/*;q=0.8" }))).toBe(true)
  expect(wantsPage(open("/", { Accept: "*/*" }))).toBe(false)
  expect(wantsPage(open("/"))).toBe(false)
})

test("has its own policy, is not kept and names the request", () => {
  const { status, headers } = errorPage({
    status: 500,
    request: open("/"),
    requestId: "one",
    locale: "en",
    homeHref: "/",
    texts: messages.en,
  })
  expect(status).toBe(500)
  expect(headers.get("Content-Type")).toBe("text/html; charset=utf-8")
  expect(headers.get("Cache-Control")).toBe("no-store")
  expect(headers.get("X-Request-Id")).toBe("one")
  expect(headers.get("Content-Security-Policy")).toMatch(
    /^default-src 'none'; style-src 'nonce-[\w+/=]+'; img-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'$/
  )
})

test.each([
  ["/a", 500, "en", "Something went wrong", "/"],
  ["/vi/a", 500, "vi", "Đã có lỗi xảy ra", "/vi/"],
  ["/%", 400, "en", "The web address is not valid", "/"],
  ["/vi/%", 400, "vi", "Địa chỉ trang không hợp lệ", "/vi/"],
  ["/vi/a.js", 404, "vi", "Không tìm thấy trang", "/vi/"],
])("%s with %d speaks %s", async (path, status, lang, title, home) => {
  const html = await read(path, status)
  expect(html).toContain(`<html lang="${lang}"`)
  expect(html).toContain(`<title>${title}</title>`)
  expect(html).toContain(`<h1>${title}</h1>`)
  expect(html).toContain(`href="${home}"`)
})

test("offers another try only where it can help", async () => {
  expect(await read("/a", 500)).toContain("Try again")
  expect(await read("/%", 400)).not.toContain("Try again")
  expect(await read("/a.js", 404)).not.toContain("Try again")
})

test("shows a reference only when there is one", async () => {
  expect(await read("/a")).not.toContain("Reference")
  const page = errorPage({
    status: 500,
    request: open("/"),
    requestId: "one",
    locale: "en",
    homeHref: "/",
    texts: messages.en,
  })
  expect(await page.text()).toContain("Reference: <code>one</code>")
})

test("no part of the address gets into the page", async () => {
  const html = await read(`//evil.test/"><script>alert(1)</script>?q=evil`)
  expect(html).not.toMatch(/evil|<script/)
})

test.each([
  ["theme=dark", ' class="dark"'],
  ["a=b; theme=light", ' class="light"'],
  ["theme=system", ""],
  ["other-theme=dark", ""],
  ['theme="><b>', ""],
])("the cookie %s decides the theme", async (Cookie, attribute) => {
  expect(await read("/", 500, { Cookie })).toContain(
    `<html lang="en"${attribute}>`
  )
})

test("has the colors of the app", async () => {
  const html = await read("/")
  const css = await readFile("../ui/src/styles/globals.css", "utf8")
  for (const name of ["background", "foreground"]) {
    const values = [...css.matchAll(new RegExp(` --${name}: (.+);`, "g"))].map(
      ([, value]) => value
    )
    expect(values).toHaveLength(2)
    expect(html).toContain(`light-dark(${values.join(", ")})`)
  }
})
