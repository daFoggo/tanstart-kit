import { ButtonLink } from "@workspace/ui/components/button"
import type { PageProps } from "keycloakify/login/pages/PageProps"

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
        <ButtonLink size="wrap" href={url.loginAction}>
          {msg("continueSignIn")}
        </ButtonLink>
      </div>
      <div className="kc-steps">
        <p>{msg("emailLinkIdp2")}</p>
        <ButtonLink size="wrap" variant="outline" href={url.loginAction}>
          {msg("sendEmailAgain")}
        </ButtonLink>
      </div>
    </Template>
  )
}
