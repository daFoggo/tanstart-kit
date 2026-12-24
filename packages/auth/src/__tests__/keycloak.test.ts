import { expect, test } from "vite-plus/test"

import { realmRoles } from "../providers/keycloak.server"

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
  expect(realmRoles(token)).toEqual(roles)
})
