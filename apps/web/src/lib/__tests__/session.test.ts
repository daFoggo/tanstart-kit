import { expect, test, vi } from "vite-plus/test"

import { ForbiddenError } from "../forbidden"
import { requireRole } from "../session"

vi.mock("../auth.server", () => ({ auth: {} }))
vi.mock("@/env.server", () => ({ env: {} }))

async function call(roles: string[]) {
  const user = { id: "u1", name: "Lan", email: null, roles }
  const result: unknown = await requireRole("admin").options.server?.({
    // @ts-expect-error -- Start's own result type is internal
    next: () => "passed",
    context: { session: { provider: "p", user, accessToken: "t" } },
  })
  return result
}

test("lets a user with the role through", async () => {
  await expect(call(["editor", "admin"])).resolves.toBe("passed")
})

test.each([[[]], [["editor"]], [["administrator"]]])(
  "refuses a user with the roles %j",
  async (roles) => {
    await expect(call(roles)).rejects.toBeInstanceOf(ForbiddenError)
  }
)
