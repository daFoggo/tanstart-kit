import DefaultPage from "keycloakify/login/DefaultPage"
import { lazy } from "react"

import { classes, removing } from "./classes"
import { useI18n } from "./i18n"
import type { KcContext } from "./KcContext"
import { Template } from "./template"

const UserProfileFormFields = lazy(
  () => import("keycloakify/login/UserProfileFormFields")
)
const RecoveryCodes = lazy(
  () => import("./pages/login-recovery-authn-code-config")
)
const ResetPassword = lazy(() => import("./pages/login-reset-password"))
const PageExpired = lazy(() => import("./pages/login-page-expired"))
const VerifyEmail = lazy(() => import("./pages/login-verify-email"))
const LinkEmail = lazy(() => import("./pages/login-idp-link-email"))
const OverrideLink = lazy(
  () => import("./pages/login-idp-link-confirm-override")
)
const LogoutConfirm = lazy(() => import("./pages/logout-confirm"))
const ResetOtp = lazy(() => import("./pages/login-reset-otp"))
const Info = lazy(() => import("./pages/info"))
const ErrorPage = lazy(() => import("./pages/error"))

const REMOVING = new Set<KcContext["pageId"]>([
  "delete-account-confirm.ftl",
  "delete-credential.ftl",
])

export default function KcPage({ kcContext }: { kcContext: KcContext }) {
  const { i18n } = useI18n({ kcContext })
  if (i18n.isFetchingTranslations) return null

  const shared = {
    i18n,
    Template,
    doUseDefaultCss: false,
    classes: REMOVING.has(kcContext.pageId) ? removing : classes,
  }

  if (kcContext.pageId === "login-recovery-authn-code-config.ftl") {
    return <RecoveryCodes {...shared} kcContext={kcContext} />
  }
  if (kcContext.pageId === "login-reset-password.ftl") {
    return <ResetPassword {...shared} kcContext={kcContext} />
  }
  if (kcContext.pageId === "login-page-expired.ftl") {
    return <PageExpired {...shared} kcContext={kcContext} />
  }
  if (kcContext.pageId === "login-verify-email.ftl") {
    return <VerifyEmail {...shared} kcContext={kcContext} />
  }
  if (kcContext.pageId === "login-idp-link-email.ftl") {
    return <LinkEmail {...shared} kcContext={kcContext} />
  }
  if (kcContext.pageId === "login-idp-link-confirm-override.ftl") {
    return <OverrideLink {...shared} kcContext={kcContext} />
  }
  if (kcContext.pageId === "logout-confirm.ftl") {
    return <LogoutConfirm {...shared} kcContext={kcContext} />
  }
  if (kcContext.pageId === "login-reset-otp.ftl") {
    return <ResetOtp {...shared} kcContext={kcContext} />
  }
  if (kcContext.pageId === "info.ftl") {
    return <Info {...shared} kcContext={kcContext} />
  }
  if (kcContext.pageId === "error.ftl") {
    return <ErrorPage {...shared} kcContext={kcContext} />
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
