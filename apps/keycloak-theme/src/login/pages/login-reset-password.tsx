import { Button } from "@workspace/ui/components/button"
import { kcSanitize } from "keycloakify/lib/kcSanitize"
import { getKcClsx } from "keycloakify/login/lib/kcClsx"
import type { PageProps } from "keycloakify/login/pages/PageProps"

import { wrapping } from "../classes"
import type { I18n } from "../i18n"
import type { KcContext } from "../KcContext"

export default function LoginResetPassword(
  props: PageProps<
    Extract<KcContext, { pageId: "login-reset-password.ftl" }>,
    I18n
  >
) {
  const { kcContext, i18n, doUseDefaultCss, classes, Template } = props
  const { url, realm, auth, messagesPerField } = kcContext
  const { msg } = i18n
  const { kcClsx } = getKcClsx({ doUseDefaultCss, classes })
  const failed = messagesPerField.existsError("username")
  const emailOrName = realm.registrationEmailAsUsername
    ? "email"
    : "usernameOrEmail"
  const label = realm.loginWithEmailAllowed ? emailOrName : "username"

  return (
    <Template
      {...props}
      displayMessage={!failed}
      headerNode={msg("emailForgotTitle")}
    >
      <p>
        {msg(
          realm.duplicateEmailsAllowed
            ? "emailInstructionUsername"
            : "emailInstruction"
        )}
      </p>
      <form id="kc-reset-password-form" action={url.loginAction} method="post">
        <div className={kcClsx("kcFormGroupClass")}>
          <label htmlFor="username" className={kcClsx("kcLabelClass")}>
            {msg(label)}
          </label>
          <input
            id="username"
            name="username"
            className={kcClsx("kcInputClass")}
            // oxlint-disable-next-line jsx-a11y/no-autofocus -- the only field of the page, as on the sign-in of Keycloak
            autoFocus
            defaultValue={auth.attemptedUsername ?? ""}
            aria-invalid={failed}
          />
          {failed && (
            <span
              id="input-error-username"
              className={kcClsx("kcInputErrorMessageClass")}
              aria-live="polite"
              dangerouslySetInnerHTML={{
                __html: kcSanitize(messagesPerField.get("username")),
              }}
            />
          )}
        </div>
        <Button className={wrapping} type="submit">
          {msg("sendInstructions")}
        </Button>
      </form>
    </Template>
  )
}
