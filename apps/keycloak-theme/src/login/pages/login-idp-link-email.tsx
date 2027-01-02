import type { PageProps } from "keycloakify/login/pages/PageProps"

import { wrappingLink } from "../classes"
import type { I18n } from "../i18n"
import type { KcContext } from "../KcContext"

export default function LoginIdpLinkEmail(
  props: PageProps<
    Extract<KcContext, { pageId: "login-idp-link-email.ftl" }>,
    I18n
  >
) {
  const { kcContext, i18n, Template } = props
  const { url, realm, brokerContext, idpAlias } = kcContext
  const { msg } = i18n

  return (
    <Template {...props} headerNode={msg("emailLinkIdpTitle", idpAlias)}>
      <p>
        {msg(
          "emailLinkIdp1",
          idpAlias,
          brokerContext.username,
          realm.displayName
        )}
      </p>
      <div className="kc-steps">
        <p>{msg("emailVerifiedElsewhere")}</p>
        <a className={wrappingLink()} href={url.loginAction}>
          {msg("continueSignIn")}
        </a>
      </div>
      <div className="kc-steps">
        <p>{msg("emailLinkIdp2")}</p>
        <a className={wrappingLink("outline")} href={url.loginAction}>
          {msg("sendEmailAgain")}
        </a>
      </div>
    </Template>
  )
}
