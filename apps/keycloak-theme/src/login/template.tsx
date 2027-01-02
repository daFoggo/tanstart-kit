import {
  IconAlertCircle,
  IconAlertTriangle,
  IconCircleCheck,
  IconInfoCircle,
} from "@tabler/icons-react"
import { Alert, AlertDescription } from "@workspace/ui/components/alert"
import { Button, buttonVariants } from "@workspace/ui/components/button"
import { ButtonGroup } from "@workspace/ui/components/button-group"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@workspace/ui/components/card"
import { Page, PageTitle } from "@workspace/ui/custom/page"
import { cn } from "cn"
import { kcSanitize } from "keycloakify/lib/kcSanitize"
import { useInitialize } from "keycloakify/login/Template.useInitialize"
import type { TemplateProps } from "keycloakify/login/TemplateProps"

import { wrapping, wrappingLink } from "./classes"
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
    <>
      <title>{documentTitle ?? msgStr("loginTitle", realmName)}</title>
      {enabledLanguages.length > 1 && (
        <header className="flex justify-end p-4">
          <ButtonGroup aria-label={msgStr("languages")}>
            {enabledLanguages.map(({ languageTag, label, href }) => {
              const isCurrent = languageTag === currentLanguage.languageTag
              return (
                <a
                  key={languageTag}
                  data-slot="button"
                  className={cn(
                    buttonVariants({ variant: "outline" }),
                    isCurrent
                      ? "bg-muted dark:bg-muted"
                      : "bg-transparent dark:bg-transparent"
                  )}
                  href={href}
                  lang={languageTag}
                  hrefLang={languageTag}
                  aria-current={isCurrent || undefined}
                >
                  {languageTag.toUpperCase()}
                  <span className="sr-only">{label}</span>
                </a>
              )
            })}
          </ButtonGroup>
        </header>
      )}
      <Page className="items-center justify-center">
        <Card className="w-full max-w-sm">
          <CardHeader>
            {title && (
              <CardTitle>
                <PageTitle id="kc-page-title">{title}</PageTitle>
              </CardTitle>
            )}
            <CardDescription>{realmName}</CardDescription>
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
              <CardDescription>{required}</CardDescription>
            )}
          </CardHeader>
          <CardContent>
            <div ref={repairMarkup} className="kc-content">
              {displayMessage &&
                message &&
                (message.type !== "warning" || !isAppInitiatedAction) && (
                  <Alert
                    className="border-0 p-0"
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
                    className={wrapping}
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
        {back && (
          <a className={wrappingLink("link")} href={back.href}>
            {msg(back.text)}
          </a>
        )}
      </Page>
    </>
  )
}
