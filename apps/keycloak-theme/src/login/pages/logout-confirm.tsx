import { Button } from "@workspace/ui/components/button"
import type { PageProps } from "keycloakify/login/pages/PageProps"

import { wrapping } from "../classes"
import type { I18n } from "../i18n"
import type { KcContext } from "../KcContext"

export default function LogoutConfirm(
  props: PageProps<Extract<KcContext, { pageId: "logout-confirm.ftl" }>, I18n>
) {
  const { kcContext, i18n, Template } = props
  const { url, logoutConfirm } = kcContext
  const { msg, msgStr } = i18n

  return (
    <Template {...props} headerNode={msg("logoutConfirmTitle")}>
      <p>{msg("logoutConfirmHeader")}</p>
      <form action={url.logoutConfirmAction} method="post">
        <input type="hidden" name="session_code" value={logoutConfirm.code} />
        <Button
          className={wrapping}
          type="submit"
          name="confirmLogout"
          id="kc-logout"
          value={msgStr("doLogout")}
        >
          {msg("doLogout")}
        </Button>
      </form>
    </Template>
  )
}
