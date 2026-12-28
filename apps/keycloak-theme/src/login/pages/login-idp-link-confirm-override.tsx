import { Button, ButtonLink } from "@workspace/ui/components/button"
import type { PageProps } from "keycloakify/login/pages/PageProps"

import type { I18n } from "../i18n"
import type { KcContext } from "../KcContext"

export default function LoginIdpLinkConfirmOverride(
  props: PageProps<
    Extract<KcContext, { pageId: "login-idp-link-confirm-override.ftl" }>,
    I18n
  >
) {
  const { kcContext, i18n, Template } = props
  const { url, idpDisplayName } = kcContext
  const { msg } = i18n

  return (
    <Template {...props} headerNode={msg("confirmOverrideIdpTitle")}>
      <form action={url.loginAction} method="post" className="kc-steps">
        <ButtonLink
          size="wrap"
          id="loginRestartLink"
          href={url.loginRestartFlowUrl}
        >
          {msg("restartSignIn")}
        </ButtonLink>
        <Button
          size="wrap"
          variant="outline"
          type="submit"
          name="submitAction"
          id="confirmOverride"
          value="confirmOverride"
        >
          {msg("confirmOverrideIdpContinue", idpDisplayName)}
        </Button>
      </form>
    </Template>
  )
}
