import { kcSanitize } from "keycloakify/lib/kcSanitize"
import type { PageProps } from "keycloakify/login/pages/PageProps"

import { wrappingLink } from "../classes"
import type { I18n } from "../i18n"
import type { KcContext } from "../KcContext"

export default function ErrorPage(
  props: PageProps<Extract<KcContext, { pageId: "error.ftl" }>, I18n>
) {
  const { kcContext, i18n, Template } = props
  const { message, client, skipLink } = kcContext
  const { msg } = i18n

  return (
    <Template {...props} displayMessage={false} headerNode={msg("errorTitle")}>
      <p dangerouslySetInnerHTML={{ __html: kcSanitize(message.summary) }} />
      {!skipLink && client?.baseUrl && (
        <a
          data-slot="button"
          className={wrappingLink()}
          id="backToApplication"
          href={client.baseUrl}
        >
          {msg("backToApplication")}
        </a>
      )}
    </Template>
  )
}
