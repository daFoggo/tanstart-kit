import { expect, test, vi } from "vite-plus/test"

import { keycloak, unverifiedRealmRoles } from "../keycloak.server"

const hints = { locale: "vi", theme: "dark" }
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
  await expect(start("https://app.test/auth/callback", hints)).rejects.toThrow(
    "down"
  )
  const { url } = await start("https://app.test/auth/callback", hints)
  expect(url).toContain(`${issuer}/auth?`)
  expect(request).toHaveBeenCalledTimes(2)
  request.mockRestore()
})

test("hands language and theme to Keycloak's pages", async () => {
  const issuer = "http://keycloak.test/realms/web"
  const request = vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
    Response.json({
      issuer,
      authorization_endpoint: `${issuer}/auth`,
      end_session_endpoint: `${issuer}/logout`,
    })
  )
  const provider = keycloak({ issuer, clientId: "web", clientSecret: "s" })
  const { url } = await provider.start("https://app.test/auth/callback", hints)
  expect(Object.fromEntries(new URL(url).searchParams)).toMatchObject({
    ui_locales: "vi",
    theme: "dark",
  })
  const signOutUrl = new URL(
    (await provider.signOutUrl?.("https://app.test/vi/login", hints)) ?? ""
  )
  expect(signOutUrl.origin + signOutUrl.pathname).toBe(`${issuer}/logout`)
  expect(Object.fromEntries(signOutUrl.searchParams)).toEqual({
    client_id: "web",
    post_logout_redirect_uri: "https://app.test/vi/login",
    ui_locales: "vi",
    theme: "dark",
  })
  request.mockRestore()
})
