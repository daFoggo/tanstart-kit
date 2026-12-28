import english from "keycloakify/login/i18n/messages_defaultSet/en"
import { createElement } from "react"
import { createRoot } from "react-dom/client"
import { expect, test, vi } from "vite-plus/test"

import { useI18n } from "../i18n"
import vietnamese from "../i18n.vi"
import { mockPage } from "../mock"

const placeholders = (text: string) =>
  (text.match(/\{[^}]*\}/g) ?? []).toSorted()

test("every Vietnamese text exists and keeps the placeholders of the English one", () => {
  const wrong = Object.entries<string>(english).filter(([key, text]) => {
    const translated: unknown = Reflect.get(vietnamese, key)
    return (
      typeof translated !== "string" ||
      (translated.trim() === "") !== (text.trim() === "") ||
      placeholders(translated).join() !== placeholders(text).join()
    )
  })
  expect(wrong).toEqual([])
  expect(Object.keys(vietnamese).toSorted()).toEqual(
    Object.keys(english).toSorted()
  )
})

test.each(["en", "vi"])(
  "a locked account gets the answer of a wrong password, %s",
  async (language) => {
    const kcContext = mockPage("login.ftl", language)
    function Answers() {
      const { i18n } = useI18n({ kcContext })
      if (i18n.isFetchingTranslations) return null
      return [
        i18n.msgStr("accountTemporarilyDisabledMessage"),
        i18n.msgStr("invalidUserMessage"),
      ].join("|")
    }
    const container = document.createElement("div")
    const root = createRoot(container)
    root.render(createElement(Answers))
    await vi.waitFor(() => {
      expect(container.textContent).toContain("|")
    })
    const [locked, wrong] = (container.textContent ?? "").split("|")
    expect(locked).toBe(wrong)
    expect(wrong).toMatch(language === "en" ? /^Invalid/ : /^Tên/)
    root.unmount()
  }
)
