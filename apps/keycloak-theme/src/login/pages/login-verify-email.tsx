import { ButtonLink } from "@workspace/ui/components/button"
import type { PageProps } from "keycloakify/login/pages/PageProps"

import type { I18n } from "../i18n"
import type { KcContext } from "../KcContext"

export default function LoginVerifyEmail(
  props: PageProps<
    Extract<KcContext, { pageId: "login-verify-email.ftl" }>,
    I18n
  >
) {
  const { kcContext, i18n, Template } = props
  const { url, user } = kcContext
  const { msg } = i18n

  return (
    <Template {...props} headerNode={msg("emailVerifyTitle")}>
      <p>{msg("emailVerifyInstruction1", user?.email ?? "")}</p>
      <div className="kc-steps">
        <p>{msg("emailVerifyInstruction2")}</p>
        <ButtonLink size="wrap" variant="outline" href={url.loginAction}>
          {msg("sendEmailAgain")}
        </ButtonLink>
      </div>
    </Template>
  )
}
