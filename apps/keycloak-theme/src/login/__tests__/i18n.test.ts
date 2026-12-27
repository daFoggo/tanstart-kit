import { expect, test } from "vite-plus/test"
import english from "keycloakify/login/i18n/messages_defaultSet/en"

import vietnamese from "../i18n.vi"

const placeholders = (text: string) =>
  (text.match(/\{[^}]*\}/g) ?? []).toSorted()

test("every Vietnamese text exists and keeps the placeholders of the English one", () => {
  const wrong = Object.entries<string>(english).filter(([key, text]) => {
    const translated: unknown = Reflect.get(vietnamese, key)
    return (
      typeof translated !== "string" ||
      translated.trim() === "" ||
      placeholders(translated).join() !== placeholders(text).join()
    )
  })
  expect(wrong).toEqual([])
  expect(Object.keys(vietnamese).toSorted()).toEqual(
    Object.keys(english).toSorted()
  )
})
