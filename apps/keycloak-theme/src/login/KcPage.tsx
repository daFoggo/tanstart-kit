import type { PageProps } from "keycloakify/login/pages/PageProps"
import UserProfileFormFields from "keycloakify/login/UserProfileFormFields"
import type { ComponentType } from "react"

import { classes, removing } from "./classes"
import { useI18n } from "./i18n"
import type { I18n } from "./i18n"
import type { KcContext } from "./KcContext"
import { Template } from "./template"

type Page = ComponentType<
  PageProps<KcContext, I18n> & {
    UserProfileFormFields: typeof UserProfileFormFields
    doMakeUserConfirmPassword: boolean
  }
>
type PageFile = { default: Page }

const STOCK = "/node_modules/keycloakify/login/pages/"
const own = import.meta.glob<PageFile>("./pages/*.tsx")
const stock = import.meta.glob<PageFile>(
  "/node_modules/keycloakify/login/pages/*.js",
  { exhaustive: true }
)

const REMOVING = new Set<KcContext["pageId"]>([
  "delete-account-confirm.ftl",
  "delete-credential.ftl",
])

export async function loadPage(pageId: KcContext["pageId"]) {
  const name = pageId.replace(".ftl", "")
  const stockName = name.replace(
    /(^|-)(\w)/g,
    (_match, _dash, letter: string) => letter.toUpperCase()
  )
  const load = own[`./pages/${name}.tsx`] ?? stock[`${STOCK}${stockName}.js`]
  if (!load) throw new Error(`No page for ${pageId}`)
  return (await load()).default
}

export function KcPage({
  kcContext,
  Page,
}: {
  kcContext: KcContext
  Page: Page
}) {
  const { i18n } = useI18n({ kcContext })
  if (i18n.isFetchingTranslations) return null
  return (
    <Page
      kcContext={kcContext}
      i18n={i18n}
      Template={Template}
      doUseDefaultCss={false}
      classes={REMOVING.has(kcContext.pageId) ? removing : classes}
      UserProfileFormFields={UserProfileFormFields}
      doMakeUserConfirmPassword
    />
  )
}
