import { expect, test, vi } from "vite-plus/test"

import { describeAccount } from "../server"

vi.mock("@workspace/core/env", () => ({ env: {} }))
vi.mock("@workspace/auth/instance", () => ({ auth: {} }))

test.each([
  ["password", null],
  ["keycloak", "Keycloak"],
  ["removed", null],
])(
  "the page gets the profile, the roles and the name behind %s, never the token",
  (provider, name) => {
    const user = { id: "u1", name: "Old name", email: null, roles: ["admin"] }
    const profile = { id: "u1", name: "Lan", email: "lan@example.test" }
    expect(
      describeAccount({ provider, user, accessToken: "secret" }, profile, [
        { id: "password", kind: "password", name: "Password" },
        { id: "keycloak", kind: "redirect", name: "Keycloak" },
      ])
    ).toEqual({ ...profile, provider: name, roles: ["admin"] })
  }
)
