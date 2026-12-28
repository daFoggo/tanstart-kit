import {
  IconAlertCircle,
  IconAlertTriangle,
  IconChevronLeft,
  IconCircleCheck,
  IconInfoCircle,
} from "@tabler/icons-react"
import { Alert, AlertDescription } from "@workspace/ui/components/alert"
import { ButtonLink, Button } from "@workspace/ui/components/button"
import { ButtonGroup } from "@workspace/ui/components/button-group"
import { Card, CardContent, CardHeader } from "@workspace/ui/components/card"
import { Frame, FrameFooter } from "@workspace/ui/components/frame"
import { Page, PageDescription, PageTitle } from "@workspace/ui/components/page"
import { kcSanitize } from "keycloakify/lib/kcSanitize"
import { useInitialize } from "keycloakify/login/Template.useInitialize"
import type { TemplateProps } from "keycloakify/login/TemplateProps"

import type { I18n } from "./i18n"
import type { KcContext } from "./KcContext"
import { repairMarkup } from "./repair-markup"

const icons = {
  success: IconCircleCheck,
  warning: IconAlertTriangle,
  error: IconAlertCircle,
  info: IconInfoCircle,
}

function wayBack(kcContext: KcContext) {
  if (
    kcContext.pageId === "register.ftl" ||
    kcContext.pageId === "login-reset-password.ftl"
  ) {
    return { href: kcContext.url.loginUrl, text: "backToLogin" } as const
  }
  if (
    kcContext.pageId === "logout-confirm.ftl" &&
    !kcContext.logoutConfirm.skipLink &&
    kcContext.client?.baseUrl
  ) {
    return {
      href: kcContext.client.baseUrl,
      text: "backToApplication",
    } as const
  }
  return null
}

export function Template({
  displayInfo = false,
  displayMessage = true,
  displayRequiredFields = false,
  headerNode,
  socialProvidersNode = null,
  infoNode = null,
  documentTitle,
  kcContext,
  i18n,
  doUseDefaultCss,
  children,
}: TemplateProps<KcContext, I18n>) {
  const { msg, msgStr, currentLanguage, enabledLanguages } = i18n
  const { realm, auth, url, message, isAppInitiatedAction } = kcContext
  const { isReadyToRender } = useInitialize({ kcContext, doUseDefaultCss })
  if (!isReadyToRender) return null

  const realmName = realm.displayName || realm.name
  const required = `* ${msgStr("requiredFields")}`
  const back = wayBack(kcContext)
  const title =
    kcContext.pageId === "select-organization.ftl"
      ? msg("organization.select")
      : headerNode
  const Icon = icons[message?.type ?? "info"]

  return (
    <Page size="md">
      <title>{documentTitle ?? msgStr("loginTitle", realmName)}</title>
      {back && (
        <div>
          <ButtonLink variant="ghost" size="wrap" href={back.href}>
            <IconChevronLeft aria-hidden="true" data-icon="inline-start" />
            {msg(back.text)}
          </ButtonLink>
        </div>
      )}
      <Frame size="lg">
        <Card>
          <CardHeader>
            {title && <PageTitle id="kc-page-title">{title}</PageTitle>}
            <PageDescription>{realmName}</PageDescription>
            {auth?.showUsername && !auth.showResetCredentials && (
              <div id="kc-username" className="flex flex-wrap gap-x-2">
                <span
                  id="kc-attempted-username"
                  className="min-w-0 wrap-anywhere"
                >
                  {auth.attemptedUsername}
                </span>
                <a
                  id="reset-login"
                  className="kc-link"
                  href={url.loginRestartFlowUrl}
                >
                  {msg("restartLoginTooltip")}
                </a>
              </div>
            )}
            {displayRequiredFields && (
              <PageDescription>{required}</PageDescription>
            )}
          </CardHeader>
          <CardContent>
            <div ref={repairMarkup} className="kc-content">
              {displayMessage &&
                message &&
                (message.type !== "warning" || !isAppInitiatedAction) && (
                  <Alert
                    variant={
                      message.type === "error" ? "destructive" : "default"
                    }
                  >
                    <Icon aria-hidden="true" />
                    <AlertDescription
                      dangerouslySetInnerHTML={{
                        __html: kcSanitize(message.summary),
                      }}
                    />
                  </Alert>
                )}
              {children}
              {auth?.showTryAnotherWayLink && (
                <form action={url.loginAction} method="post">
                  <input type="hidden" name="tryAnotherWay" value="on" />
                  <Button
                    type="submit"
                    variant="link"
                    size="wrap"
                    id="try-another-way"
                  >
                    {msg("doTryAnotherWay")}
                  </Button>
                </form>
              )}
              {socialProvidersNode}
              {displayInfo && <div id="kc-info">{infoNode}</div>}
            </div>
          </CardContent>
        </Card>
        {enabledLanguages.length > 1 && (
          <FrameFooter>
            <ButtonGroup aria-label={msgStr("languages")}>
              {enabledLanguages.map(({ languageTag, label, href }) => (
                <ButtonLink
                  key={languageTag}
                  variant="outline"
                  href={href}
                  lang={languageTag}
                  hrefLang={languageTag}
                  aria-current={
                    languageTag === currentLanguage.languageTag || undefined
                  }
                >
                  {languageTag.toUpperCase()}
                  <span className="sr-only">{label}</span>
                </ButtonLink>
              ))}
            </ButtonGroup>
          </FrameFooter>
        )}
      </Frame>
    </Page>
  )
}
