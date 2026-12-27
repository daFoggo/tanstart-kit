import { LOGIN_THEME_PAGE_IDS } from "keycloakify/bin/shared/constants"
import { createGetKcContextMock } from "keycloakify/login/KcContext"

const { getKcContextMock } = createGetKcContextMock({
  kcContextExtension: { themeName: "tanstart" as const, properties: {} },
  kcContextExtensionPerPage: {},
})

type PageId = Parameters<typeof getKcContextMock>[0]["pageId"]

export function mockPage(
  pageId: PageId,
  language: string,
  overrides: object = {}
) {
  return getKcContextMock({
    pageId,
    overrides: {
      locale: {
        currentLanguageTag: language,
        supported: [
          { languageTag: "en", label: "English", url: "?lang=en" },
          { languageTag: "vi", label: "Tiếng Việt", url: "?lang=vi" },
        ],
      },
      realm: { name: "tanstart", displayName: "Tanstart", displayNameHtml: "" },
      ...overrides,
    },
  })
}

export function mockFromAddress(search: string) {
  const query = new URLSearchParams(search)
  const pageId = LOGIN_THEME_PAGE_IDS.find((id) => id === query.get("page"))
  return mockPage(pageId ?? "login.ftl", query.get("lang") ?? "en")
}
