import { expect, test } from "vite-plus/test"

import { importRules } from "../lint-boundaries"

const refused = (layer: Parameters<typeof importRules>[0]) =>
  JSON.stringify(importRules(layer))

test("only Keycloak's pages, which have no loader, may not wait behind a fallback", () => {
  expect(refused("theme")).toContain("Suspense")
  expect(refused("theme")).toContain("keycloakify/login/DefaultPage")
  for (const layer of ["route", "feature", "featureFolder", "shared"] as const)
    expect(refused(layer)).not.toContain("Suspense")
})
