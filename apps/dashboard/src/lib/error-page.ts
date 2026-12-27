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
}: {
  status: number
  request: Request
  requestId?: string
}) {
  const locale = extractLocaleFromUrl(request.url) ?? baseLocale
  const inLocale = { locale }
  return renderErrorPage({
    status,
    request,
    requestId,
    locale,
    homeHref: localizeHref(import.meta.env.BASE_URL, inLocale),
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
    },
  })
}
