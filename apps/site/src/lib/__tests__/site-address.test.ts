import { expect, test } from "vite-plus/test"

import { siteAddress } from "../site-address"

const vercel = {
  VERCEL: "1",
  VERCEL_PROJECT_PRODUCTION_URL: "site.test",
  VERCEL_BRANCH_URL: "branch.test",
  VERCEL_URL: "one.test",
}

test.each([
  ["nothing set", {}, "http://localhost:3002"],
  ["another port", { PORT: "5700" }, "http://localhost:5700"],
  ["its own setting", { APP_URL: "https://my.test" }, "https://my.test"],
  [
    "vercel dev",
    { VERCEL: "1", VERCEL_ENV: "development", PORT: "3000" },
    "http://localhost:3000",
  ],
  ["production", { ...vercel, VERCEL_ENV: "production" }, "https://site.test"],
  ["a preview", { ...vercel, VERCEL_ENV: "preview" }, "https://branch.test"],
  [
    "a preview without a branch",
    { ...vercel, VERCEL_ENV: "preview", VERCEL_BRANCH_URL: "" },
    "https://one.test",
  ],
])("the address with %s", (_, env, address) => {
  expect(siteAddress(env)).toBe(address)
})

test("a deployment that does not know its address does not start", () => {
  expect(() => siteAddress({ VERCEL: "1" })).toThrow(
    "System Environment Variables"
  )
})
