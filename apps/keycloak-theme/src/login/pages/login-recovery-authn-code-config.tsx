import { IconAlertTriangle } from "@tabler/icons-react"
import {
  Alert,
  AlertDescription,
  AlertTitle,
} from "@workspace/ui/components/alert"
import { Button } from "@workspace/ui/components/button"
import { getKcClsx } from "keycloakify/login/lib/kcClsx"
import { useScript } from "keycloakify/login/pages/LoginRecoveryAuthnCodeConfig.useScript"
import type { PageProps } from "keycloakify/login/pages/PageProps"
import { useState } from "react"

import type { I18n } from "../i18n"
import type { KcContext } from "../KcContext"

const LIST = "kc-recovery-codes-list"

const numbered = (code: string, index: number) =>
  `${index + 1}: ${code.slice(0, 4)}-${code.slice(4, 8)}-${code.slice(8)}`

export default function LoginRecoveryAuthnCodeConfig({
  kcContext,
  i18n,
  doUseDefaultCss,
  Template,
  classes,
}: PageProps<
  Extract<KcContext, { pageId: "login-recovery-authn-code-config.ftl" }>,
  I18n
>) {
  const { kcClsx } = getKcClsx({ doUseDefaultCss, classes })
  const { recoveryAuthnCodesConfigBean: codes, isAppInitiatedAction } =
    kcContext
  const { msg, msgStr } = i18n
  const [saved, setSaved] = useState(false)
  useScript({ olRecoveryCodesListId: LIST, i18n })

  return (
    <Template
      kcContext={kcContext}
      i18n={i18n}
      doUseDefaultCss={doUseDefaultCss}
      classes={classes}
      headerNode={msg("recovery-code-config-header")}
    >
      <Alert className="border-0 p-0">
        <IconAlertTriangle aria-hidden="true" />
        <AlertTitle>{msg("recovery-code-config-warning-title")}</AlertTitle>
        <AlertDescription>
          {msg("recovery-code-config-warning-message")}
        </AlertDescription>
      </Alert>
      <ol id={LIST} className={kcClsx("kcRecoveryCodesList")}>
        {codes.generatedRecoveryAuthnCodesList.map((code, index) => (
          <li key={code}>{numbered(code, index)}</li>
        ))}
      </ol>
      <div className={kcClsx("kcRecoveryCodesActions")}>
        <Button id="printRecoveryCodes" variant="outline">
          {msg("recovery-codes-print")}
        </Button>
        <Button id="downloadRecoveryCodes" variant="outline">
          {msg("recovery-codes-download")}
        </Button>
        <Button id="copyRecoveryCodes" variant="outline">
          {msg("recovery-codes-copy")}
        </Button>
      </div>
      <form action={kcContext.url.loginAction} method="post">
        <input
          type="hidden"
          name="generatedRecoveryAuthnCodes"
          value={codes.generatedRecoveryAuthnCodesAsString}
        />
        <input type="hidden" name="generatedAt" value={codes.generatedAt} />
        <input
          type="hidden"
          name="userLabel"
          value={msgStr("recovery-codes-label-default")}
        />
        <label className={kcClsx("kcFormOptionsClass")}>
          <input
            type="checkbox"
            name="kcRecoveryCodesConfirmationCheck"
            className={kcClsx("kcCheckInputClass")}
            checked={saved}
            onChange={(event) => {
              setSaved(event.target.checked)
            }}
          />
          {msg("recovery-codes-confirmation-message")}
        </label>
        <label className={kcClsx("kcFormOptionsClass")}>
          <input
            type="checkbox"
            name="logout-sessions"
            value="on"
            className={kcClsx("kcCheckInputClass")}
          />
          {msg("logoutOtherSessions")}
        </label>
        <div className="kc-steps">
          <input
            type="submit"
            id="saveRecoveryAuthnCodesBtn"
            className={kcClsx("kcButtonClass", "kcButtonPrimaryClass")}
            value={msgStr("recovery-codes-action-complete")}
            disabled={!saved}
          />
          {isAppInitiatedAction && (
            <Button
              type="submit"
              variant="outline"
              name="cancel-aia"
              value="true"
            >
              {msg("recovery-codes-action-cancel")}
            </Button>
          )}
        </div>
      </form>
    </Template>
  )
}
