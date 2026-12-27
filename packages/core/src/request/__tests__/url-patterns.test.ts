import { URLPattern } from "urlpattern-polyfill"
import { expect, test } from "vite-plus/test"

import { urlPatterns } from "../url-patterns"

function find(path: string) {
  const url = `https://app.test:3000${path}`
  for (const { localized } of urlPatterns) {
    for (const [locale, pattern] of localized) {
      const match = new URLPattern(pattern).exec(url)
      if (match) return [locale, match.pathname.groups.path ?? ""]
    }
  }
  return undefined
}

test.each([
  ["/", "en", ""],
  ["/account", "en", "account"],
  ["/vi/", "vi", ""],
  ["/vi/account", "vi", "account"],
  ["/dashboard", "en", ""],
  ["/dashboard/session", "en", "session"],
  ["/dashboard/vi", "vi", ""],
  ["/dashboard/vi/session", "vi", "session"],
  ["/dashboard/video", "en", "video"],
  ["/dashboardx", "en", "dashboardx"],
])("%s is a page in %s", (path, locale, rest) => {
  expect(find(path)).toEqual([locale, rest])
})
