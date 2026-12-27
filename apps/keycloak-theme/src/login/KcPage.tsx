import DefaultPage from "keycloakify/login/DefaultPage"
import { lazy } from "react"

import { classes } from "./classes"
import { useI18n } from "./i18n"
import type { KcContext } from "./KcContext"
import { Template } from "./template"

const UserProfileFormFields = lazy(
  () => import("keycloakify/login/UserProfileFormFields")
)
const RecoveryCodes = lazy(
  () => import("./pages/login-recovery-authn-code-config")
)

export default function KcPage({ kcContext }: { kcContext: KcContext }) {
  const { i18n } = useI18n({ kcContext })
  if (i18n.isFetchingTranslations) return null

  const shared = { i18n, classes, Template, doUseDefaultCss: false }

  if (kcContext.pageId === "login-recovery-authn-code-config.ftl") {
    return <RecoveryCodes {...shared} kcContext={kcContext} />
  }
  return (
    <DefaultPage
      {...shared}
      kcContext={kcContext}
      UserProfileFormFields={UserProfileFormFields}
      doMakeUserConfirmPassword
    />
  )
}
