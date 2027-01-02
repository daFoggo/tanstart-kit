import { Button } from "@workspace/ui/components/button"
import { getKcClsx } from "keycloakify/login/lib/kcClsx"
import type { PageProps } from "keycloakify/login/pages/PageProps"
import { Fragment } from "react"

import { wrapping } from "../classes"
import type { I18n } from "../i18n"
import type { KcContext } from "../KcContext"

export default function LoginResetOtp(
  props: PageProps<Extract<KcContext, { pageId: "login-reset-otp.ftl" }>, I18n>
) {
  const { kcContext, i18n, doUseDefaultCss, classes, Template } = props
  const { url, messagesPerField, configuredOtpCredentials } = kcContext
  const { msg } = i18n
  const { kcClsx } = getKcClsx({ doUseDefaultCss, classes })

  return (
    <Template
      {...props}
      displayMessage={!messagesPerField.existsError("totp")}
      headerNode={msg("removeAuthenticator")}
    >
      <form id="kc-otp-reset-form" action={url.loginAction} method="post">
        <div>
          <p>{msg("otp-reset-description")}</p>
          {configuredOtpCredentials.userOtpCredentials.map(
            ({ id, userLabel }) => (
              <Fragment key={id}>
                <input
                  id={id}
                  className={kcClsx("kcLoginOTPListInputClass")}
                  type="radio"
                  name="selectedCredentialId"
                  value={id}
                  defaultChecked={
                    id === configuredOtpCredentials.selectedCredentialId
                  }
                />
                <label htmlFor={id} className={kcClsx("kcLoginOTPListClass")}>
                  {userLabel}
                </label>
              </Fragment>
            )
          )}
        </div>
        <Button className={wrapping} variant="destructive" type="submit">
          {msg("doRemove")}
        </Button>
      </form>
    </Template>
  )
}
