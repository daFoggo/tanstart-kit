import { ButtonLink } from "@workspace/ui/components/button"
import type { PageProps } from "keycloakify/login/pages/PageProps"

import type { I18n } from "../i18n"
import type { KcContext } from "../KcContext"

export default function LoginPageExpired(
  props: PageProps<
    Extract<KcContext, { pageId: "login-page-expired.ftl" }>,
    I18n
  >
) {
  const { kcContext, i18n, Template } = props
  const { url } = kcContext
  const { msg } = i18n

  return (
    <Template {...props} headerNode={msg("pageExpiredTitle")}>
      <p>{msg("pageExpiredHelp")}</p>
      <div className="kc-steps">
        <ButtonLink size="wrap" id="loginContinueLink" href={url.loginAction}>
          {msg("continueSignIn")}
        </ButtonLink>
        <ButtonLink
          size="wrap"
          variant="outline"
          id="loginRestartLink"
          href={url.loginRestartFlowUrl}
        >
          {msg("restartSignIn")}
        </ButtonLink>
      </div>
    </Template>
  )
}
