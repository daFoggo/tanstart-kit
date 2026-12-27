import { createRoot } from "react-dom/client"
import { expect, test, vi } from "vite-plus/test"

import KcPage from "../KcPage"
import { mockPage } from "../mock"

vi.mock("../i18n.vi", () => {
  throw new Error("the file did not load")
})

test("a Vietnamese page falls back to English when its texts do not load", async () => {
  const root = createRoot(document.body)
  root.render(<KcPage kcContext={mockPage("login.ftl", "vi")} />)
  await vi.waitFor(
    () => {
      expect(
        document.querySelector("label[for=username]")?.textContent
      ).toContain("Username or email")
    },
    { timeout: 4000 }
  )
  root.unmount()
})
