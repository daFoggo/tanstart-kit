import { expect, test } from "vite-plus/test"

import { baseLocale, locales } from "@/paraglide/runtime"
import { returnAddress } from "../return-address"

const all: readonly string[] = locales
const translated = all
  .filter((locale) => locale !== baseLocale)
  .map((locale) => `/dashboard/${locale}`)

test.each([
  ["/dashboard/account?a=1", "/dashboard/account?a=1"],
  ["/dashboard/login", "/dashboard"],
  ["/dashboard/login/", "/dashboard"],
  ["/dashboard/login?redirect=/dashboard/login", "/dashboard"],
  ["/dashboard/login-help", "/dashboard/login-help"],
  ["/dashboard/video/login", "/dashboard/video/login"],
  ...translated.flatMap((home) => [
    [`${home}/account`, `${home}/account`],
    [`${home}/login`, home],
    [`${home}/login#x`, home],
  ]),
])(
  "after a sign-in asked for from %j the visitor sees %s",
  (asked, expected) => {
    expect(returnAddress(asked)).toBe(expected)
  }
)
