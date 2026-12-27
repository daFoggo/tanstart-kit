import { expect, test } from "vite-plus/test"

import { returnAddress } from "../return-address"

test.each([
  ["/dashboard/account?a=1", "/dashboard/account?a=1"],
  ["/dashboard/vi/account", "/dashboard/vi/account"],
  ["/dashboard/login", "/dashboard"],
  ["/dashboard/login/", "/dashboard"],
  ["/dashboard/login?redirect=/dashboard/login", "/dashboard"],
  ["/dashboard/vi/login", "/dashboard/vi"],
  ["/dashboard/vi/login#x", "/dashboard/vi"],
  ["/dashboard/login-help", "/dashboard/login-help"],
])(
  "after a sign-in asked for from %j the visitor sees %s",
  (asked, expected) => {
    expect(returnAddress(asked)).toBe(expected)
  }
)
