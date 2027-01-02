import type { PageProps } from "keycloakify/login/pages/PageProps"

import { wrappingLink } from "../classes"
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
        <a
          className={wrappingLink()}
          id="loginContinueLink"
          href={url.loginAction}
        >
          {msg("continueSignIn")}
        </a>
        <a
          className={wrappingLink("outline")}
          id="loginRestartLink"
          href={url.loginRestartFlowUrl}
        >
          {msg("restartSignIn")}
        </a>
      </div>
    </Template>
  )
}
