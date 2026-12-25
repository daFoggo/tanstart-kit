import { expect, test, vi } from "vite-plus/test"

import { keycloak, unverifiedRealmRoles } from "../keycloak.server"

const jwt = (claims: object) =>
  `e30.${Buffer.from(JSON.stringify(claims)).toString("base64url")}.signature`

test.each([
  [
    jwt({ realm_access: { roles: ["admin", "quản-lý"] } }),
    ["admin", "quản-lý"],
  ],
  [jwt({ sub: "u1" }), []],
  ["opaque", []],
  ["a.b.c", []],
])("reads the realm roles of %s", (token, roles) => {
  expect(unverifiedRealmRoles(token)).toEqual(roles)
})

test("asks Keycloak again after an outage", async () => {
  const issuer = "http://keycloak.test/realms/web"
  const request = vi
    .spyOn(globalThis, "fetch")
    .mockRejectedValueOnce(new TypeError("down"))
    .mockResolvedValueOnce(
      Response.json({ issuer, authorization_endpoint: `${issuer}/auth` })
    )
  const { start } = keycloak({ issuer, clientId: "web", clientSecret: "s" })
  await expect(start("https://app.test/auth/callback")).rejects.toThrow("down")
  const { url } = await start("https://app.test/auth/callback")
  expect(url).toContain(`${issuer}/auth?`)
  expect(request).toHaveBeenCalledTimes(2)
  request.mockRestore()
})
