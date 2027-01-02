import { errorPage as renderErrorPage } from "@workspace/core/errors/error-page"

import { m } from "@/paraglide/messages"
import {
  baseLocale,
  extractLocaleFromUrl,
  localizeHref,
} from "@/paraglide/runtime"

export function errorPage({
  status,
  request,
  requestId,
  homeHref,
  texts,
}: {
  status: number
  request: Request
  requestId?: string
  homeHref?: string
  texts?: Partial<Parameters<typeof renderErrorPage>[0]["texts"]>
}) {
  const locale = extractLocaleFromUrl(request.url) ?? baseLocale
  const inLocale = { locale }
  return renderErrorPage({
    status,
    request,
    requestId,
    locale,
    homeHref: homeHref ?? localizeHref("/", inLocale),
    texts: {
      title: m.error_title({}, inLocale),
      text: m.error_text({}, inLocale),
      badUrlTitle: m.error_bad_url_title({}, inLocale),
      badUrlText: m.error_bad_url_text({}, inLocale),
      notFoundTitle: m.error_not_found_title({}, inLocale),
      notFoundText: m.error_not_found({}, inLocale),
      reference: m.error_reference({}, inLocale),
      retry: m.error_retry({}, inLocale),
      home: m.error_home({}, inLocale),
      ...texts,
    },
  })
}
