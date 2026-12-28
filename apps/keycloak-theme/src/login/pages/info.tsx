import { ButtonLink } from "@workspace/ui/components/button"
import { kcSanitize } from "keycloakify/lib/kcSanitize"
import type { PageProps } from "keycloakify/login/pages/PageProps"

import type { I18n } from "../i18n"
import type { KcContext } from "../KcContext"

export default function Info(
  props: PageProps<Extract<KcContext, { pageId: "info.ftl" }>, I18n>
) {
  const { kcContext, i18n, Template } = props
  const {
    messageHeader,
    message,
    requiredActions,
    skipLink,
    pageRedirectUri,
    actionUri,
    client,
  } = kcContext
  const { msg, advancedMsg, advancedMsgStr } = i18n
  const next = skipLink
    ? undefined
    : pageRedirectUri || actionUri || client?.baseUrl

  return (
    <Template
      {...props}
      displayMessage={false}
      headerNode={
        <span
          dangerouslySetInnerHTML={{
            __html: kcSanitize(
              messageHeader ? advancedMsgStr(messageHeader) : message.summary
            ),
          }}
        />
      }
    >
      {messageHeader && (
        <p dangerouslySetInnerHTML={{ __html: kcSanitize(message.summary) }} />
      )}
      {requiredActions && requiredActions.length > 0 && (
        <ul>
          {requiredActions.map((action) => (
            <li key={action}>{advancedMsg(`requiredAction.${action}`)}</li>
          ))}
        </ul>
      )}
      {next && (
        <ButtonLink size="wrap" href={next}>
          {msg(
            !pageRedirectUri && actionUri ? "doContinue" : "backToApplication"
          )}
        </ButtonLink>
      )}
    </Template>
  )
}
